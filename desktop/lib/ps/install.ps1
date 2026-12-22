# Instalacja wybranych sterowników z Windows Update: punkt przywracania, kopia starego sterownika, instalacja.
# Wejście: { restore, backupDir, items: [{ id, device }] }
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'Stop'
$req = Read-Request
$items = @($req.items)

if ($req.restore) {
  Emit 'step' ([ordered]@{ step = 'restore' })
  $state = 'off'
  try {
    $since = (Get-Date).AddHours(-24)
    $before = @(Get-ComputerRestorePoint -ErrorAction SilentlyContinue)
    $recent = $before | Where-Object { [Management.ManagementDateTimeConverter]::ToDateTime($_.CreationTime) -gt $since }
    if ($recent) { $state = 'recent' }   # Windows pozwala na jeden punkt na dobę
    else {
      Checkpoint-Computer -Description 'Drivers by Paker' -RestorePointType DEVICE_DRIVER_INSTALL
      $top = { [long](@($args[0]) | Measure-Object SequenceNumber -Maximum).Maximum }
      if ((& $top @(Get-ComputerRestorePoint)) -gt (& $top $before)) { $state = 'created' }
    }
  } catch { $state = 'off' }
  Emit 'restore' $state
  if ($state -eq 'off' -and -not $req.withoutRestore) { Emit 'result' ([ordered]@{ stopped = 'restore'; results = @() }); exit 0 }
}

try { $wu = New-WuSearcher } catch { Emit 'error' (Get-ErrorCode $_); exit 1 }
$results = @(); $reboot = $false; $BUSY = '0x80240016'
for ($i = 0; $i -lt $items.Count; $i++) {
  $it = $items[$i]
  $res = [ordered]@{ id = $it.id; device = $it.device; ok = $false; code = ''; oldInf = ''; oldVer = ''; newInf = ''; backup = ''; reboot = $false }
  try {
    Emit 'step' ([ordered]@{ step = 'download'; index = $i; id = $it.id })
    $u = Find-Update $wu.searcher $it.id
    if (-not $u) { throw 'missing' }
    if (-not $u.EulaAccepted) { $u.AcceptEula() }   # treść licencji użytkownik widział w oknie potwierdzenia
    $col = New-Object -ComObject Microsoft.Update.UpdateColl
    [void]$col.Add($u)
    if (-not $u.IsDownloaded) {
      $dl = $wu.session.CreateUpdateDownloader(); $dl.Updates = $col
      $dr = $dl.Download()
      if ($dr.ResultCode -ne 2) { $res.code = 'download 0x{0:X8}' -f $dr.HResult; throw 'download' }
    }
    if ($it.device) {
      $res.oldInf = Get-DeviceInf $it.device; $res.oldVer = Get-DeviceProp $it.device 'DriverVersion'
      if ($res.oldInf -match '^oem\d+\.inf$') {
        $dir = Join-Path $req.backupDir ([guid]::NewGuid().ToString('N'))
        [void](New-Item -ItemType Directory -Force $dir)
        & $pnputil /export-driver $res.oldInf $dir | Out-Null
        if ($LASTEXITCODE -ne 0 -or -not (Get-ChildItem $dir -Recurse -Filter *.inf)) { $res.code = 'backup'; throw 'backup' }
        $res.backup = $dir
      }
    }
    Emit 'step' ([ordered]@{ step = 'install'; index = $i; id = $it.id })
    $ins = $wu.session.CreateUpdateInstaller(); $ins.Updates = $col
    # 0x80240016: Windows instaluje coś innego albo czeka na restart. Czekamy do 10 minut i próbujemy znowu.
    for ($n = 0; ; $n++) {
      if ($ins.RebootRequiredBeforeInstallation) { $res.reboot = $true; $res.code = 'reboot'; break }
      $res.code = ''
      if ($ins.IsBusy) { $res.code = $BUSY }
      else {
        try {
          $ir = $ins.Install(); $one = $ir.GetUpdateResult(0)
          $res.ok = $one.ResultCode -eq 2; $res.reboot = [bool]$ir.RebootRequired
          if (-not $res.ok) { $res.code = '0x{0:X8}' -f $one.HResult }
        } catch { $res.code = Get-ErrorCode $_ }
      }
      if ($res.code -ne $BUSY -or $n -ge 40) { break }
      Emit 'step' ([ordered]@{ step = 'wait'; index = $i; id = $it.id })
      Start-Sleep 15
    }
    if ($res.reboot) { $reboot = $true }
    if ($it.device) { $res.newInf = Get-DeviceInf $it.device }
  } catch { if (-not $res.code) { $res.code = Get-ErrorCode $_ } }
  $results += $res
  Emit 'item' $res
}
Emit 'result' ([ordered]@{ results = @($results); reboot = $reboot })
