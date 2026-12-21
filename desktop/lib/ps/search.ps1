# Wyszukanie sterowników w Windows Update. Dopasowanie do sprzętu robi sam Windows.
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'Stop'
try {
  $wu = New-WuSearcher
  $seen = @{}; $list = @()
  $queries = "IsInstalled=0 and IsHidden=0 and Type='Driver'", "IsInstalled=0 and IsHidden=0 and Type='Driver' and DeploymentAction='OptionalInstallation'"
  for ($i = 0; $i -lt $queries.Count; $i++) {
    try { $r = $wu.searcher.Search($queries[$i]) } catch { if ($i -eq 0) { throw } else { continue } }
    foreach ($u in $r.Updates) {
      $id = $u.Identity.UpdateID
      if ($seen[$id]) { continue }
      $seen[$id] = 1
      $list += [ordered]@{
        id = $id; title = [string]$u.Title; model = [string]$u.DriverModel; provider = [string]$u.DriverProvider
        cls = [string]$u.DriverClass; hwid = [string]$u.DriverHardwareID
        date = $(if ($u.DriverVerDate) { ([datetime]$u.DriverVerDate).ToString('yyyy-MM-dd') })
        size = [long]$u.MaxDownloadSize; eula = $(if (-not $u.EulaAccepted) { [string]$u.EulaText })
      }
    }
  }
  Emit 'result' ([ordered]@{ updates = @($list) })
} catch { Emit 'error' (Get-ErrorCode $_); exit 1 }
