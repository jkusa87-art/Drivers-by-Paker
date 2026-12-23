# Ponowne wykrycie sprzętu. Wejście: { devices: [id] } – te urządzenia Windows dodatkowo uruchamia od nowa.
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'SilentlyContinue'
$r = Read-Request
foreach ($d in @($r.devices)) { if ($d) { & $pnputil /restart-device "$d" | Out-Null } }
& $pnputil /scan-devices | Out-Null
$code = $LASTEXITCODE
Start-Sleep -Seconds 4
Emit 'result' @{ code = $code }
