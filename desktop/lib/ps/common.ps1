# Wspólne: wejście JSON (stdin, UTF-8) i wyjście jako linie JSON. Dołączane przez skrypty obok.
$ProgressPreference = 'SilentlyContinue'
$WarningPreference = 'SilentlyContinue'
$pnputil = Join-Path $env:SystemRoot 'System32\pnputil.exe'
$out = New-Object IO.StreamWriter([Console]::OpenStandardOutput(), (New-Object Text.UTF8Encoding($false)))
$out.AutoFlush = $true
function Emit([string]$type, $data) { $out.WriteLine((ConvertTo-Json ([ordered]@{ t = $type; d = $data }) -Depth 8 -Compress)) }
function Read-Request {
  $r = New-Object IO.StreamReader([Console]::OpenStandardInput(), [Text.Encoding]::UTF8)
  $text = $r.ReadToEnd()
  if ($text.Trim()) { $text | ConvertFrom-Json }
}
function Day($d) { if ($d) { ([datetime]$d).ToUniversalTime().ToString('yyyy-MM-dd') } else { $null } }
# HRESULT może siedzieć w wyjątku wewnętrznym (wywołania COM)
function Get-ErrorCode($e) {
  $x = $e.Exception
  while ($x.InnerException) { $x = $x.InnerException }
  '0x{0:X8}' -f $x.HResult
}
function New-WuSearcher {
  $session = New-Object -ComObject Microsoft.Update.Session
  $session.ClientApplicationID = 'Drivers by Paker'
  $s = $session.CreateUpdateSearcher()
  $s.ServerSelection = 2   # zawsze publiczne Windows Update, także gdy komputer ma ustawiony WSUS
  $s.Online = $true
  @{ session = $session; searcher = $s }
}
function Find-Update($searcher, [string]$id) {
  if ($id -notmatch '^[0-9a-fA-F-]{36}$') { throw 'id' }
  # aktualizacje opcjonalne wymagają na części systemów osobnego kryterium
  foreach ($q in "UpdateID='$id'", "UpdateID='$id' and DeploymentAction='OptionalInstallation'") {
    try { $r = $searcher.Search($q); if ($r.Updates.Count) { return , $r.Updates.Item(0) } } catch { $last = $_ }
  }
  if ($last) { throw $last }
  $null
}
function Get-DeviceProp([string]$instance, [string]$key) {
  try { [string](Get-PnpDeviceProperty -InstanceId $instance -KeyName "DEVPKEY_Device_$key" -ErrorAction Stop).Data } catch { '' }
}
function Get-DeviceInf([string]$instance) { Get-DeviceProp $instance 'DriverInfPath' }
