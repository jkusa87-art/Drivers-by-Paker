# Prawdziwa instalacja z Windows Update: udawane urządzenia z identyfikatorami znanych układów (tylko jednorazowa maszyna GitHub).
# Korzysta z Run, Ok i $ps z ci-windows.ps1 oraz z klasy PakerDev z ci-undo.ps1.
if (-not $env:GITHUB_ACTIONS) { throw 'Ten test instaluje sterowniki. Uruchamiaj go tylko na maszynie GitHub.' }
. (Join-Path $ps 'common.ps1')
$ids = 'USB\VID_10C4&PID_EA60', 'USB\VID_0403&PID_6001', 'USB\VID_067B&PID_2303', 'USB\VID_1A86&PID_7523', 'PCI\VEN_10EC&DEV_8168', 'USB\VID_0BDA&PID_8153'
$n = 0; foreach ($id in $ids) { [PakerDev]::Add("PAKERWU$n", $id); $n++ }
$dir = Join-Path $env:RUNNER_TEMP 'dp-wu'; [void](New-Item -ItemType Directory -Force "$dir\backup")
$scan = Run 'scan.ps1'; $scan | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 "$dir\scan.json"
Ok (@($scan.devices | Where-Object id -like 'ROOT\PAKERWU*').Count -eq $ids.Count) 'udawane urządzenia widoczne w skanie'
$found = Run 'search.ps1'; $found | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 "$dir\found.json"
$found.updates | ForEach-Object { Write-Host "    $($_.title) | $($_.cls) | $($_.hwid) | $($_.size)" }
$plan = node -e "const fs=require('fs'),r=(f)=>JSON.parse(fs.readFileSync(process.argv[1]+'/'+f,'utf8').replace(/^\uFEFF/,''));const m=require('./desktop/lib/match').match(r('scan.json').devices,r('found.json').updates);console.log(JSON.stringify({items:m.devices.filter(d=>/^ROOT.PAKERWU/.test(d.id)&&d.best).sort((a,b)=>a.best.size-b.best.size).map(d=>({device:d.id,code:d.code,kind:d.best.kind,id:d.best.id,title:d.best.title,version:d.best.version})),loose:m.loose.length}))" $dir | ConvertFrom-Json
Write-Host "    $($plan | ConvertTo-Json -Depth 5 -Compress)"
if (-not $plan.items) { Write-Host '::warning::Windows Update nie zaproponował sterownika na tej maszynie: prawdziwa instalacja nie została sprawdzona.'; return }
$t = $plan.items[0]

# blokada jednego sterownika i jej zdjęcie
$g = Run 'guard.ps1' @{ op = 'hide'; id = $t.id; on = $true; list = $true }; Ok (@($g.hidden.id) -contains $t.id) "blokada jednego sterownika: $($t.title)"
Ok (@((Run 'search.ps1').updates.id) -notcontains $t.id) 'zablokowany sterownik znika z wyszukiwania'
$g = Run 'guard.ps1' @{ op = 'hide'; id = $t.id; on = $false; list = $true }; Ok (@($g.hidden.id) -notcontains $t.id) 'odblokowanie'
Ok (@((Run 'search.ps1').updates.id) -contains $t.id) 'odblokowany sterownik wraca do wyszukiwania'

# blokada wszystkich nie może ukryć wyników przed programem
[void](Run 'guard.ps1' @{ op = 'policy'; on = $true }); $c = @((Run 'search.ps1').updates).Count; [void](Run 'guard.ps1' @{ op = 'policy'; on = $false })
Write-Host "    przy włączonej blokadzie wszystkich: $c z $(@($found.updates).Count)"

$r = Run 'install.ps1' @{ restore = $false; withoutRestore = $true; backupDir = "$dir\backup"; items = @(@{ id = $t.id; device = $t.device }) }
Write-Host "    $($r | ConvertTo-Json -Depth 5 -Compress)"; $x = @($r.results)[0]
Ok ($x.ok -and $x.newInf -match '^oem\d+\.inf$' -and $x.newInf -ne $x.oldInf) "instalacja z Windows Update ($($x.newInf), $(Get-DeviceProp $t.device 'DriverVersion'))"
$u = Run 'undo.ps1' @{ device = $t.device; oldInf = $x.oldInf; oldVer = $x.oldVer; newInf = $x.newInf; backup = $x.backup }
Write-Host "    $($u | ConvertTo-Json -Compress)"
Ok ($u.state -eq 'ok' -and -not (Get-WindowsDriver -Online | Where-Object Driver -eq $x.newInf)) 'cofnięcie sterownika z Windows Update'
