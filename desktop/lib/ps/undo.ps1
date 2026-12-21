# Cofnięcie jednej instalacji. Wejście: { device, oldInf, newInf, backup }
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
  if ($r.backup) { & $pnputil /add-driver (Join-Path $r.backup '*.inf') /subdirs /install | Out-Null }
  & $pnputil /scan-devices | Out-Null
  Start-Sleep -Seconds 2
  Emit 'result' ([ordered]@{ inf = (Get-DeviceInf $r.device); reboot = ($code -eq 3010) })
} catch { Emit 'error' (Get-ErrorCode $_); exit 1 }
