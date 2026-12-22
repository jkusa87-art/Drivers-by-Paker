# Sprawdza przebieg skryptów na atrapach (pnputil, Windows Update, CIM). Działa też na Linuksie, niczego nie instaluje.
$ErrorActionPreference = 'Stop'
$ps = Join-Path $PSScriptRoot '../lib/ps'; $exe = (Get-Process -Id $PID).Path
$tmp = Join-Path ([IO.Path]::GetTempPath()) "dp-$PID"; [void](New-Item -ItemType Directory -Force "$tmp/win/System32", "$tmp/backup", "$tmp/pack")
$fake = "$tmp/win/System32/pnputil.exe"
@'
#!/bin/sh
echo "$@" >> "$DP_LOG"
case "$1" in
 /export-driver) echo x > "$3/a.inf";;
 /delete-driver) [ -n "$DP_AFTER" ] && printf '%s' "$DP_AFTER" > "$DP_STATE"; [ -n "$DP_GONE" ] && : > "$DP_STATE";;
 /add-driver) case "$2" in *zly*) exit 5;; *obcy*) exit 259;; *restart*) exit 3010;; esac;;
esac
exit 0
'@.Replace("`r", '') | Set-Content -NoNewline $fake
chmod +x $fake
# Linux obcina kody wyjścia do 8 bitów (259 -> 3, 3010 -> 194), więc testowana kopia skryptów ma je przeliczone
[void](New-Item -ItemType Directory "$tmp/ps")
Get-ChildItem $ps -Filter *.ps1 | ForEach-Object { (Get-Content $_.FullName -Raw) -replace '\b259\b', '3' -replace '\b3010\b', '194' | Set-Content "$tmp/ps/$($_.Name)" }
$ps = "$tmp/ps"
$env:SystemRoot = "$tmp/win"; $env:DP_LOG = "$tmp/log"; $env:DP_STATE = "$tmp/state"
@'
$global:inf = 'oem1.inf'
function global:Get-PnpDeviceProperty { param($InstanceId, $KeyName, $ErrorAction)
  if ($KeyName -like '*DriverVersion') { return [pscustomobject]@{ Data = $(if ($env:DP_VER) { $env:DP_VER } else { '1.0.0.0' }) } }
  if (Test-Path $env:DP_STATE) { return [pscustomobject]@{ Data = [IO.File]::ReadAllText($env:DP_STATE) } }
  [pscustomobject]@{ Data = $global:inf } }
function global:Get-CimInstance($c) { if ($c -eq 'Win32_ComputerSystem') { [pscustomobject]@{ Model = 'M1'; Manufacturer = 'Dell Inc.' } } elseif ($c -eq 'Win32_PnPEntity') { [pscustomobject]@{ PNPDeviceID = 'A'; Name = 'Karta "ż"'; HardwareID = @('PCI\VEN_1'); CompatibleID = $null; ConfigManagerErrorCode = 28 } } }
function global:Get-ComputerRestorePoint { }
function global:Checkpoint-Computer { if ($env:DP_NORESTORE) { throw 'off' }; function global:Get-ComputerRestorePoint { [pscustomobject]@{ SequenceNumber = 5 } } }
function global:Start-Sleep { }
$up = { param($id, $fail) $u = [pscustomobject]@{ Identity = [pscustomobject]@{ UpdateID = $id }; Title = "T - Net - 1.2.3.4"; DriverModel = 'm'; DriverProvider = 'p'; DriverClass = 'Net'; DriverHardwareID = 'PCI\VEN_1'; DriverVerDate = [datetime]'2024-05-06'; MaxDownloadSize = 5; EulaAccepted = $true; EulaText = ''; IsDownloaded = $false; Fail = $fail; BundledUpdates = @() }
  $u | Add-Member ScriptMethod CopyFromCache { param($d, $x) Set-Content "$d/n.inf" x } -PassThru }
$global:all = @((& $up '11111111-1111-1111-1111-111111111111' $false), (& $up '22222222-2222-2222-2222-222222222222' $true))
function global:New-Object {
  param([Parameter(Position = 0)]$TypeName, [Parameter(Position = 1)]$ArgumentList, $ComObject)
  if (-not $ComObject) { return , (Microsoft.PowerShell.Utility\New-Object -TypeName $TypeName -ArgumentList $ArgumentList) }
  if ($ComObject -like '*UpdateColl') { return , (Microsoft.PowerShell.Utility\New-Object Collections.ArrayList) }
  $s = [pscustomobject]@{ ClientApplicationID = '' }
  $s | Add-Member ScriptMethod CreateUpdateSearcher {
    [pscustomobject]@{ ServerSelection = 0; Online = $false } | Add-Member ScriptMethod Search { param($q)
      if ($q -match 'Optional') { throw 'E' }
      $l = Microsoft.PowerShell.Utility\New-Object Collections.ArrayList; $id = if ($q -match "UpdateID='([^']+)") { $Matches[1] }
      foreach ($u in $global:all) { if (-not $id -or $u.Identity.UpdateID -eq $id) { [void]$l.Add($u) } }
      $l | Add-Member ScriptMethod Item { param($i) $this[$i] } -Force
      [pscustomobject]@{ Updates = $l } } -PassThru }
  $s | Add-Member ScriptMethod CreateUpdateDownloader { [pscustomobject]@{ Updates = $null } | Add-Member ScriptMethod Download { [pscustomobject]@{ ResultCode = 2; HResult = 0 } } -PassThru }
  $s | Add-Member ScriptMethod CreateUpdateInstaller { [pscustomobject]@{ Updates = $null; IsBusy = $false; RebootRequiredBeforeInstallation = [bool]$env:DP_REBOOT } | Add-Member ScriptMethod Install { if ([int]$env:DP_BUSY -gt 0) { $env:DP_BUSY = [int]$env:DP_BUSY - 1; throw (Microsoft.PowerShell.Utility\New-Object Runtime.InteropServices.COMException 'busy', -2145124330) }; $f = $this.Updates[0].Fail; if (-not $f) { $global:inf = 'oem9.inf' }
      [pscustomobject]@{ RebootRequired = -not $f; F = $f } | Add-Member ScriptMethod GetUpdateResult { param($i) [pscustomobject]@{ ResultCode = $(if ($this.F) { 4 } else { 2 }); HResult = $(if ($this.F) { -2145124318 } else { 0 }) } } -PassThru } -PassThru }
  $s
}
if ($env:DP_INF) { $global:inf = $env:DP_INF }
'@ | Set-Content "$tmp/mock.ps1"
function Run($script, $in, $extra = '') {
  $text = if ($in) { $in | ConvertTo-Json -Depth 5 -Compress } else { '' }
  $o = $text | & $exe -NoProfile -Command ". '$tmp/mock.ps1'; & '$ps/$script' $extra" 2>&1
  $o | ForEach-Object { try { "$_" | ConvertFrom-Json } catch { Write-Host "  $_" } }
}
function Ok($cond, $what) { if (-not $cond) { throw "BŁĄD: $what" }; Write-Host "ok  $what" }
function Res($r) { ($r | Where-Object t -eq 'result').d }
$a = '11111111-1111-1111-1111-111111111111'; $b = '22222222-2222-2222-2222-222222222222'

$d = Res (Run 'scan.ps1'); Ok ($d.pc.model -eq 'M1' -and $d.devices[0].code -eq 28 -and $d.devices[0].name -eq 'Karta "ż"') 'skan i polskie znaki'
$d = Res (Run 'search.ps1'); Ok (@($d.updates).Count -eq 2 -and $d.updates[0].date -eq '2024-05-06') 'wyszukiwanie mimo błędu drugiego zapytania'
$r = Run 'install.ps1' @{ restore = $true; backupDir = "$tmp/backup"; items = @(@{ id = $a; device = 'A' }, @{ id = $b; device = '' }, @{ id = "x' or 1=1"; device = '' }) }
$d = Res $r
Ok (($r | Where-Object t -eq 'restore').d -eq 'created') 'punkt przywracania'
Ok ($d.results[0].ok -and $d.results[0].oldInf -eq 'oem1.inf' -and $d.results[0].oldVer -eq '1.0.0.0' -and $d.results[0].newInf -eq 'oem9.inf' -and (Test-Path "$($d.results[0].backup)/a.inf") -and $d.reboot) 'instalacja z kopią starego sterownika'
Ok (-not $d.results[1].ok -and $d.results[1].code -eq '0x80240022') 'błąd jednego sterownika nie przerywa reszty'
Ok (-not $d.results[2].ok) 'zły identyfikator odrzucony'
$one = @{ restore = $false; backupDir = "$tmp/backup"; items = @(@{ id = $a; device = 'A' }) }
$env:DP_BUSY = 2; $r = Run 'install.ps1' $one; $d = Res $r; Ok ($d.results[0].ok -and -not $d.results[0].code -and @($r | Where-Object { $_.t -eq 'step' -and $_.d.step -eq 'wait' }).Count -eq 2) 'zajęty Windows Update: czeka i ponawia'
$env:DP_BUSY = 99; $d = Res (Run 'install.ps1' $one); Ok (-not $d.results[0].ok -and $d.results[0].code -eq '0x80240016') 'zajęty Windows Update: w końcu przestaje czekać'
$env:DP_BUSY = $null; $env:DP_REBOOT = 1; $d = Res (Run 'install.ps1' $one); Ok (-not $d.results[0].ok -and $d.results[0].code -eq 'reboot' -and $d.reboot) 'zaległy restart: prosi o ponowne uruchomienie'
$env:DP_REBOOT = $null
$env:DP_NORESTORE = 1
$d = Res (Run 'install.ps1' @{ restore = $true; backupDir = "$tmp/backup"; items = @(@{ id = $a; device = 'A' }) }); Ok ($d.stopped -eq 'restore') 'bez punktu przywracania pyta, zamiast instalować'
$env:DP_NORESTORE = $null

$env:DP_INF = 'oem9.inf'; Remove-Item $env:DP_LOG
$back = @{ device = 'A'; oldInf = 'oem1.inf'; oldVer = '1.0.0.0'; newInf = 'oem9.inf'; backup = "$tmp/backup" }
$env:DP_AFTER = 'oem1.inf'; $r = Run 'undo.ps1' $back
$log = Get-Content $env:DP_LOG; Ok ((Res $r) -and $log[0] -like '/add-driver*' -and $log[1] -eq '/delete-driver oem9.inf /uninstall /force') 'cofanie: najpierw stary wraca, potem nowy znika'
function Undo($in, $after, $gone, $ver) { Remove-Item $env:DP_STATE -ErrorAction SilentlyContinue; $env:DP_AFTER = $after; $env:DP_GONE = $gone; $env:DP_VER = $ver; Res (Run 'undo.ps1' $in) }
Ok ((Res $r).state -eq 'ok') 'cofanie: poprzedni sterownik potwierdzony'
Ok ((Undo $back 'oem12.inf').state -eq 'ok') 'cofanie: poprzedni pod nowym numerem, ta sama wersja'
Ok ((Undo $back 'oem12.inf' '' '7.7').state -eq 'other') 'cofanie: inny sterownik niż poprzedni'
Ok ((Undo $back '' 1).state -eq 'lost') 'cofanie: brak sterownika to nie sukces'
[void](New-Item -ItemType Directory -Force "$tmp/restart"); $late = $back.Clone(); $late.backup = "$tmp/restart"
$d = Undo $late '' 1; Ok ($d.state -eq 'reboot' -and $d.reboot) 'cofanie: restart wymagany przez stary sterownik'
$new = $back.Clone(); $new.oldInf = ''; $new.oldVer = ''; $new.backup = ''; Ok ((Undo $new '' 1).state -eq 'ok') 'cofanie: urządzenie wcześniej bez sterownika'
$env:DP_AFTER = $env:DP_GONE = $env:DP_VER = $null; Remove-Item $env:DP_STATE -ErrorAction SilentlyContinue
$env:DP_INF = 'oem7.inf'; Remove-Item $env:DP_LOG
$r = Run 'undo.ps1' @{ device = 'A'; oldInf = 'oem1.inf'; newInf = 'oem9.inf'; backup = '' }; Ok ((@($r)[0].t -eq 'error') -and -not (Test-Path $env:DP_LOG)) 'cofanie nie rusza sterownika zmienionego później'
$env:DP_INF = $null

$d = Res (Run 'export.ps1' @{ dir = "$tmp/pack"; infs = @('oem1.inf', '..\zly'); updates = @($a) })
Ok (@($d.done).Count -eq 2 -and @($d.failed).Count -eq 1) 'zapis paczki'
$drv = 'ok', 'obcy', 'zly', 'restart' | ForEach-Object { [void](New-Item -ItemType Directory -Force "$tmp/pack/drivers/$_"); @{ dir = "drivers\$_"; name = $_; cls = $(if ($_ -eq 'restart') { 'Net' } else { 'Media' }) } }
$drv += @{ dir = '..\..\etc'; name = 'ucieczka'; cls = '' }
@{ format = 1; pc = 'M'; model = 'M1'; text = @{}; drivers = $drv } | ConvertTo-Json -Depth 5 | Set-Content "$tmp/pack/pack.json"
$r = Run 'pack-install.ps1' $null "-Pack '$tmp/pack' -Json"; $d = Res $r
Ok ($d.ok -eq 2 -and $d.skip -eq 1 -and @($d.failed).Count -eq 2 -and $d.reboot) 'wgranie paczki: zliczanie i ścieżka spoza paczki odrzucona'
Ok (@($r | Where-Object t -eq 'step')[0].d.name -eq 'restart') 'sieć instalowana jako pierwsza'
Remove-Item $tmp -Recurse -Force
Write-Host 'OK: skrypty'
