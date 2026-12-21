# Drivers by Paker: instalacja sterowników z paczki. Działa bez internetu i bez programu.
# Uruchamiaj przez INSTALUJ.cmd / INSTALL.cmd. Parametr -Json: tryb dla programu.
param([string]$Pack = $PSScriptRoot, [switch]$Json)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$pnputil = Join-Path $env:SystemRoot 'System32\pnputil.exe'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$info = [IO.File]::ReadAllText((Join-Path $Pack 'pack.json'), [Text.Encoding]::UTF8) | ConvertFrom-Json
$m = $info.text
function Emit($t, $d) { [Console]::Out.WriteLine((ConvertTo-Json ([ordered]@{ t = $t; d = $d }) -Depth 6 -Compress)) }

$model = ([string](Get-CimInstance Win32_ComputerSystem).Model).Trim()
if (-not $Json) {
  Write-Host ''; Write-Host "  Drivers by Paker - $($info.pc)" -ForegroundColor Cyan; Write-Host ''
  if ($info.model -and $model -and $info.model -ne $model) {
    Write-Host "  $($m.other) $model" -ForegroundColor Yellow
    if ((Read-Host "  $($m.ask)") -notmatch '^\s*[tTyY1]') { exit 2 }
  }
}
# Sieć na początku: po niej Windows sam dociągnie resztę.
$rank = @{ Net = 0; System = 1; Extension = 8; SoftwareComponent = 9 }
$list = @($info.drivers | Sort-Object { if ($rank.ContainsKey([string]$_.cls)) { $rank[[string]$_.cls] } else { 5 } })
$ok = 0; $skip = 0; $bad = @(); $reboot = $false; $log = @("$(Get-Date -Format s) $model"); $root = [IO.Path]::GetFullPath($Pack).TrimEnd('\', '/')
for ($i = 0; $i -lt $list.Count; $i++) {
  $d = $list[$i]
  $dir = [IO.Path]::GetFullPath((Join-Path $root $d.dir))
  if ($Json) { Emit 'step' ([ordered]@{ index = $i + 1; total = $list.Count; name = $d.name }) }
  else { Write-Host ("  [{0}/{1}] {2} " -f ($i + 1), $list.Count, $d.name) -NoNewline }
  if (-not $dir.StartsWith($root + [IO.Path]::DirectorySeparatorChar) -or -not (Test-Path -LiteralPath $dir)) { $code = 2 }
  else { $text = & $pnputil /add-driver (Join-Path $dir '*.inf') /subdirs /install; $code = $LASTEXITCODE; $log += $text }
  $log += "$($d.dir) $($d.name): $code"
  # 0 = zainstalowany, 3010 = wymaga restartu, 259 = brak takiego urządzenia albo jest już lepszy sterownik
  if ($code -in 0, 3010) { $ok++; if ($code -eq 3010) { $reboot = $true }; if (-not $Json) { Write-Host 'OK' -ForegroundColor Green } }
  elseif ($code -eq 259) { $skip++; if (-not $Json) { Write-Host '-' -ForegroundColor DarkGray } }
  else { $bad += $d.name; if (-not $Json) { Write-Host "! $code" -ForegroundColor Red } }
}
if ($list.Count) { & $pnputil /scan-devices | Out-Null }
try { [IO.File]::WriteAllLines((Join-Path $root 'log.txt'), [string[]]$log, (New-Object Text.UTF8Encoding($true))) } catch { }
if ($Json) { Emit 'result' ([ordered]@{ ok = $ok; skip = $skip; failed = @($bad); reboot = $reboot }) }
else {
  Write-Host ''; Write-Host "  $($m.done) $ok   $($m.skip) $skip   $($m.fail) $($bad.Count)" -ForegroundColor Cyan
  if ($reboot) { Write-Host "  $($m.reboot)" -ForegroundColor Yellow }
}
