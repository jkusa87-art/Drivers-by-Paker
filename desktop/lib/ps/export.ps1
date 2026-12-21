# Zapis sterowników do paczki. Wejście: { dir, infs: [oemN.inf], updates: [id] }
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'Stop'
$r = Read-Request
$infs = @($r.infs | Where-Object { $_ }); $ups = @($r.updates | Where-Object { $_ }); $total = $infs.Count + $ups.Count
$done = @(); $failed = @(); $n = 0
foreach ($inf in $infs) {
  $n++; Emit 'step' ([ordered]@{ index = $n; total = $total; name = $inf })
  if ($inf -notmatch '^oem\d+\.inf$') { $failed += $inf; continue }
  $sub = 'drivers\' + $inf.Replace('.inf', ''); $dir = Join-Path $r.dir $sub
  [void](New-Item -ItemType Directory -Force $dir)
  & $pnputil /export-driver $inf $dir | Out-Null
  if ($LASTEXITCODE -eq 0 -and (Get-ChildItem $dir -Recurse -Filter *.inf)) { $done += [ordered]@{ key = $inf; dir = $sub } } else { $failed += $inf }
}
if ($ups.Count) {
  try { $wu = New-WuSearcher } catch { $wu = $null }
  foreach ($id in $ups) {
    $n++; Emit 'step' ([ordered]@{ index = $n; total = $total; name = $id })
    try {
      $u = Find-Update $wu.searcher $id
      if (-not $u.EulaAccepted) { throw 'eula' }
      if (-not $u.IsDownloaded) {
        $col = New-Object -ComObject Microsoft.Update.UpdateColl; [void]$col.Add($u)
        $dl = $wu.session.CreateUpdateDownloader(); $dl.Updates = $col
        if ($dl.Download().ResultCode -ne 2) { throw 'download' }
      }
      $sub = "drivers\wu-$($id.Substring(0, 8))-$n"; $dir = Join-Path $r.dir $sub
      [void](New-Item -ItemType Directory -Force $dir)
      $parts = @($u); if ($u.BundledUpdates.Count) { $parts = @($u.BundledUpdates) }
      foreach ($p in $parts) { $p.CopyFromCache($dir, $false) }
      foreach ($cab in @(Get-ChildItem $dir -Recurse -Filter *.cab)) {
        $to = Join-Path $dir $cab.BaseName; [void](New-Item -ItemType Directory -Force $to)
        & (Join-Path $env:SystemRoot 'System32\expand.exe') $cab.FullName '-F:*' $to | Out-Null
        if ($LASTEXITCODE -eq 0) { Remove-Item $cab.FullName }
      }
      if (-not (Get-ChildItem $dir -Recurse -Filter *.inf)) { throw 'empty' }
      $done += [ordered]@{ key = $id; dir = $sub }
    } catch { $failed += $id }
  }
}
Emit 'result' ([ordered]@{ done = @($done); failed = @($failed) })
