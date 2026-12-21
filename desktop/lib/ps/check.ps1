# Kontrola bezpieczeństwa sterowników. Tylko odczyt.
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'SilentlyContinue'
$dg = Get-CimInstance -Namespace root\Microsoft\Windows\DeviceGuard Win32_DeviceGuard
$ci = Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\CI\Config'
# PxHlpa64.sys do wersji 3.1.16: znany powód zapętlonego startu Windows 11 po włączeniu integralności pamięci
$px = Get-Item (Join-Path $env:SystemRoot 'System32\drivers\PxHlpa64.sys')
$pxv = $null; if ($px) { $i = $px.VersionInfo; $pxv = '{0}.{1}.{2}' -f $i.FileMajorPart, $i.FileMinorPart, $i.FileBuildPart }
$blocked = @{}
$ev = Get-WinEvent -FilterHashtable @{ LogName = 'Microsoft-Windows-CodeIntegrity/Operational'; Id = 3077; StartTime = (Get-Date).AddDays(-30) } -MaxEvents 500
foreach ($e in $ev) { foreach ($p in $e.Properties) { if ("$($p.Value)" -match '([^\\]+\.sys)$') { $blocked[$Matches[1].ToLower()] = 1; break } } }
Emit 'result' ([ordered]@{
  integrity = [bool](@($dg.SecurityServicesRunning) -contains 2)
  blocklist = $(if ($null -eq $ci.VulnerableDriverBlocklistEnable) { $null } else { [bool]$ci.VulnerableDriverBlocklistEnable })
  px = $pxv; pxBad = [bool]($pxv -and [version]$pxv -le [version]'3.1.16'); blocked = @($blocked.Keys | Sort-Object)
})
