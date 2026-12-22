# Cofnięcie jednej instalacji. Wejście: { device, oldInf, oldVer, newInf, backup }
# Wynik state: ok = poprzedni wrócił, reboot = okaże się po restarcie, other = działa inny, lost = urządzenie bez sterownika
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'Stop'
$r = Read-Request
try {
  if ($r.newInf -notmatch '^oem\d+\.inf$' -or $r.newInf -eq $r.oldInf) { Emit 'error' 'Tej zmiany nie da się cofnąć automatycznie.'; exit 1 }
  if ((Get-DeviceInf $r.device) -ne $r.newInf) { Emit 'error' 'Sterownik zmienił się od tamtej pory. Użyj punktu przywracania albo Menedżera urządzeń.'; exit 1 }
  # Najpierw stary pakiet wraca do magazynu Windows, dopiero potem znika nowy.
  if ($r.backup) {
    & $pnputil /add-driver (Join-Path $r.backup '*.inf') /subdirs | Out-Null
    if ($LASTEXITCODE -notin 0, 259, 3010) { Emit 'error' 'Nie udało się wczytać kopii starego sterownika. Nic nie zmieniono.'; exit 1 }
  }
  & $pnputil /delete-driver $r.newInf /uninstall /force | Out-Null
  $code = $LASTEXITCODE
  if ($code -notin 0, 3010) { Emit 'error' "Windows nie pozwolił usunąć nowego sterownika (kod $code)."; exit 1 }
  $reboot = $code -eq 3010
  if ($r.backup) { & $pnputil /add-driver (Join-Path $r.backup '*.inf') /subdirs /install | Out-Null; if ($LASTEXITCODE -eq 3010) { $reboot = $true } }
  & $pnputil /scan-devices | Out-Null
  # Windows dobiera sterownik w tle, więc na wynik trzeba chwilę poczekać
  $state = 'lost'; $inf = ''
  for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Seconds 1
    $inf = Get-DeviceInf $r.device
    if (-not $r.oldInf) { if ($inf -ne $r.newInf) { $state = 'ok'; break } }
    elseif ($inf -and $inf -ne $r.newInf) {
      if ($inf -eq $r.oldInf -or ($r.oldVer -and (Get-DeviceProp $r.device 'DriverVersion') -eq $r.oldVer)) { $state = 'ok'; break }
      $state = 'other'
    }
  }
  if ($reboot -and $state -ne 'ok') { $state = 'reboot' }
  Emit 'result' ([ordered]@{ inf = $inf; state = $state; reboot = $reboot })
} catch { Emit 'error' (Get-ErrorCode $_); exit 1 }
