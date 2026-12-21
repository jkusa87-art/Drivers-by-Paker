# Lista pakietów sterowników spoza Windows (oem*.inf) z rozmiarem na dysku. Tylko odczyt.
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'Stop'
try {
  $list = foreach ($d in Get-WindowsDriver -Online) {
    $size = 0
    try { $size = [long](Get-ChildItem (Split-Path $d.OriginalFileName) -Recurse -File -Force | Measure-Object Length -Sum).Sum } catch { }
    [ordered]@{ inf = [string]$d.Driver; original = (Split-Path $d.OriginalFileName -Leaf); cls = [string]$d.ClassName; provider = [string]$d.ProviderName
      version = [string]$d.Version; date = $(if ($d.Date) { ([datetime]$d.Date).ToString('yyyy-MM-dd') }); size = $size }
  }
  Emit 'result' ([ordered]@{ drivers = @($list) })
} catch { Emit 'error' (Get-ErrorCode $_); exit 1 }
