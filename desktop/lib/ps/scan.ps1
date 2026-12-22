# Odczyt komputera i urządzeń. Niczego nie zmienia i nie łączy się z siecią.
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'SilentlyContinue'
$cs = Get-CimInstance Win32_ComputerSystem
$prod = Get-CimInstance Win32_ComputerSystemProduct
$bb = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
$bios = Get-CimInstance Win32_BIOS | Select-Object -First 1
$os = Get-CimInstance Win32_OperatingSystem
$chassis = @((Get-CimInstance Win32_SystemEnclosure).ChassisTypes)
$laptop = [bool]($chassis | Where-Object { $_ -in 8, 9, 10, 11, 12, 14, 18, 21, 30, 31, 32 }) -or [bool](Get-CimInstance Win32_Battery)

$drv = @{}
foreach ($d in Get-CimInstance Win32_PnPSignedDriver) { if ($d.DeviceID) { $drv[$d.DeviceID] = $d } }

$devices = foreach ($e in Get-CimInstance Win32_PnPEntity) {
  $d = $drv[$e.PNPDeviceID]
  [ordered]@{
    id = $e.PNPDeviceID; name = [string]$e.Name; cls = [string]$e.PNPClass; maker = [string]$e.Manufacturer
    ids = @(@($e.HardwareID) + @($e.CompatibleID) | Where-Object { $_ }); code = [int]$e.ConfigManagerErrorCode
    version = [string]$d.DriverVersion; date = (Day $d.DriverDate); provider = [string]$d.DriverProviderName
    inf = [string]$d.InfName; signed = $d.IsSigned
  }
}
if (-not $devices) { Emit 'error' 'Windows nie zwrócił listy urządzeń.'; exit 1 }
Emit 'result' ([ordered]@{
  pc = [ordered]@{
    maker = ([string]$cs.Manufacturer).Trim(); model = ([string]$cs.Model).Trim(); family = ([string]$prod.Version).Trim()
    boardMaker = ([string]$bb.Manufacturer).Trim(); board = ([string]$bb.Product).Trim()
    serial = ([string]$bios.SerialNumber).Trim(); bios = ([string]$bios.SMBIOSBIOSVersion).Trim(); biosDate = (Day $bios.ReleaseDate)
    os = "$($os.Caption) ($($os.BuildNumber))"; laptop = $laptop; aio = [bool]($chassis -contains 13)
  }
  devices = @($devices)
})
