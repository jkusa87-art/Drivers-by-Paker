# Testy na prawdziwym Windowsie (jednorazowa maszyna GitHub). Zmienia ustawienia tej maszyny i je cofa.
$ErrorActionPreference = 'Stop'
$ps = Join-Path $PSScriptRoot '..\desktop\lib\ps'; $tmp = Join-Path $env:RUNNER_TEMP 'dp'; [void](New-Item -ItemType Directory -Force $tmp)
function Run($s, $in, $extra = @()) {
  $o = $(if ($in) { $in | ConvertTo-Json -Depth 5 -Compress } else { '' }) | powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $ps $s) @extra
  $r = $o | ForEach-Object { $_ | ConvertFrom-Json }
  $e = $r | Where-Object t -eq 'error'; if ($e) { throw "$s : $($e.d)" }
  ($r | Where-Object t -eq 'result').d
}
function Ok($c, $w) { if (-not $c) { throw "BŁĄD: $w" }; Write-Host "ok  $w" }

$scan = Run 'scan.ps1'; Ok ($scan.devices.Count -gt 10 -and $scan.pc.model) "skan: $($scan.devices.Count) urządzeń"
Ok ($null -ne $scan.pc.aio) 'rodzaj obudowy'
$store = @((Run 'store.ps1').drivers); Ok ($store.Count -gt 0) "magazyn: $($store.Count) pakietów"
$found = Run 'search.ps1'; Ok ($null -ne $found) "Windows Update: $(@($found.updates).Count)"

# prawdziwa paczka: eksport i ponowne wgranie
$small = $store | Sort-Object size | Select-Object -First 2; $pack = Join-Path $tmp 'Paczka (1) zażółć'
[void](New-Item -ItemType Directory $pack)
$x = Run 'export.ps1' @{ dir = $pack; infs = @($small.inf); updates = @() }; Ok (@($x.done).Count -eq @($small).Count) 'eksport paczki'
$info = @{ format = 1; pc = 'CI'; model = $scan.pc.model; text = @{ done = 'ok'; skip = 'skip'; fail = 'fail'; reboot = 'r' }; drivers = @($x.done | ForEach-Object { @{ dir = $_.dir; name = $_.key; cls = '' } }) }
[IO.File]::WriteAllText("$pack\pack.json", ($info | ConvertTo-Json -Depth 5)); Copy-Item (Join-Path $ps 'pack-install.ps1') "$pack\install.ps1"
$r = Run 'pack-install.ps1' $null @('-Pack', $pack, '-Json'); Ok ($r.ok + $r.skip -eq @($small).Count -and @($r.failed).Count -eq 0) "wgranie paczki (tryb programu): $($r.ok) + $($r.skip)"
node -e "require('fs').writeFileSync(process.argv[1], require('./desktop/lib/pack').CMD, 'ascii')" "$pack\INSTALUJ.cmd"
$out = '' | cmd.exe /c "`"$pack\INSTALUJ.cmd`"" 2>&1 | Out-String; $out
Ok ($out -match 'ok \d+' -and $out -notmatch 'fail [1-9]') 'INSTALUJ.cmd działa samodzielnie'

Ok (-not (Run 'guard.ps1' @{ op = 'status' }).policy) 'blokada: początkowo wyłączona'
Ok ((Run 'guard.ps1' @{ op = 'policy'; on = $true }).policy) 'blokada: włączenie'
Ok (-not (Run 'guard.ps1' @{ op = 'policy'; on = $false }).policy) 'blokada: wyłączenie'
Ok ($null -ne (Run 'guard.ps1' @{ op = 'status'; list = $true })) 'lista ukrytych'
$c = Run 'check.ps1'; $c | ConvertTo-Json -Compress; Ok ($null -ne $c.integrity -and -not $c.pxBad) 'kontrola bezpieczeństwa'

& (Join-Path $PSScriptRoot 'ci-undo.ps1')
& (Join-Path $PSScriptRoot 'ci-wu.ps1')

$k = Run 'catalog.ps1' @{ dir = $tmp }; Ok ($k.count -gt 2000 -and @($k.failed).Count -eq 0) "katalogi producentów: $($k.count) paczek"
node -e "const {search}=require('./desktop/lib/catalog');const l=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));for(const q of ['Latitude 5420','EliteBook 840 G8','20XW']){const r=search(l,q);console.log(q,r.total,JSON.stringify(r.items[0]));if(!r.total)process.exit(1)}const bad=l.filter(p=>!require('./desktop/lib/catalog').okUrl(p.u));console.log('adresy spoza listy',bad.length,bad.slice(0,2));if(bad.length>l.length*0.02)process.exit(1)" "$tmp\catalog.json"
Ok ($LASTEXITCODE -eq 0) 'wyszukiwanie w katalogach'
