# Ochrona przed podmianą sterowników przez Windows Update. Wejście: { op: status | policy | hide, on, id }
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'Stop'
$key = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate'; $name = 'ExcludeWUDriversInQualityUpdate'
function Get-Policy { [bool]((Get-ItemProperty $key -Name $name -ErrorAction SilentlyContinue).$name) }
$r = Read-Request
try {
  if ($r.op -eq 'policy') {
    if ($r.on) {
      if (-not (Test-Path $key)) { [void](New-Item $key -Force) }
      [void](New-ItemProperty $key -Name $name -Value 1 -PropertyType DWord -Force)
    } elseif (Get-Policy) { Remove-ItemProperty $key -Name $name }
  }
  if ($r.op -eq 'hide') {
    $wu = New-WuSearcher
    $u = Find-Update $wu.searcher $r.id
    # ukryte aktualizacje wychodzą tylko z osobnego zapytania
    if (-not $u) { $u = $wu.searcher.Search("IsHidden=1 and Type='Driver'").Updates | Where-Object { $_.Identity.UpdateID -eq $r.id } | Select-Object -First 1 }
    if (-not $u) { throw 'missing' }
    $u.IsHidden = [bool]$r.on
  }
  $hidden = @()
  if ($r.op -ne 'policy' -and $r.list) {
    $wu = New-WuSearcher
    foreach ($u in $wu.searcher.Search("IsHidden=1 and Type='Driver'").Updates) { $hidden += [ordered]@{ id = $u.Identity.UpdateID; title = [string]$u.Title } }
  }
  Emit 'result' ([ordered]@{ policy = (Get-Policy); hidden = @($hidden) })
} catch { Emit 'error' (Get-ErrorCode $_); exit 1 }
