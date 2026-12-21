# Oficjalne katalogi paczek sterowników: Dell, HP, Lenovo. Wejście: { dir }. Wynik trafia do pliku catalog.json.
. (Join-Path $PSScriptRoot 'common.ps1')
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$r = Read-Request
$tmp = Join-Path $r.dir ([guid]::NewGuid().ToString('N')); [void](New-Item -ItemType Directory -Force $tmp)
$list = New-Object Collections.ArrayList; $failed = @()
function Add($v, $model, $ids, $os, $date, $size, $url, $sha) { [void]$list.Add([ordered]@{ v = $v; m = ([string]$model).Trim(); id = [string]$ids; os = [string]$os; d = [string]$date; s = [long]$size; u = [string]$url; h = ([string]$sha).ToLower() }) }
function Get-Cab($url, $name, $org) {
  $cab = Join-Path $tmp "$name.cab"; $to = Join-Path $tmp $name; [void](New-Item -ItemType Directory $to)
  Invoke-WebRequest $url -OutFile $cab -UseBasicParsing
  $sig = Get-AuthenticodeSignature $cab
  if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch $org) { throw 'podpis' }
  & (Join-Path $env:SystemRoot 'System32\expand.exe') $cab '-F:*' $to | Out-Null
  $x = New-Object Xml.XmlDocument; $x.Load((Get-ChildItem $to -Recurse -File | Select-Object -First 1).FullName); $x
}
try {
  $x = Get-Cab 'https://downloads.dell.com/catalog/DriverPackCatalog.cab' 'dell' 'O=Dell'
  foreach ($p in $x.DriverPackManifest.DriverPackage) {
    if ($p.type -ne 'win') { continue }
    $sha = ($p.Cryptography.Hash | Where-Object { $_.algorithm -eq 'SHA256' }).'#text'
    $os = (@($p.SupportedOperatingSystems.OperatingSystem) | ForEach-Object { $_.Display.InnerText.Trim() } | Select-Object -Unique) -join ', '
    foreach ($g in @($p.SupportedSystems.Brand.Model) | Group-Object name) { Add 'Dell' $g.Name (($g.Group.systemID | Select-Object -Unique) -join ',') $os ([string]$p.dateTime).Substring(0, 10) $p.size "https://downloads.dell.com/$($p.path)" $sha }
  }
} catch { $failed += 'Dell' }
try {
  $x = Get-Cab 'https://hpia.hpcloud.hp.com/downloads/driverpackcatalog/HPClientDriverPackCatalog.cab' 'hp' 'O=HP Inc'
  $sp = @{}; foreach ($s in $x.GetElementsByTagName('SoftPaq')) { if ($s.Id) { $sp[[string]$s.Id] = $s } }
  foreach ($p in $x.GetElementsByTagName('ProductOSDriverPack')) {
    $s = $sp[[string]$p.SoftPaqId]; if (-not $s) { continue }
    Add 'HP' $p.SystemName $p.SystemId ([string]$p.OSName) ([datetime]::Parse([string]$s.DateReleased, [Globalization.CultureInfo]::InvariantCulture).ToString('yyyy-MM-dd')) $s.Size (([string]$s.Url) -replace '^(http|ftp):', 'https:') $s.SHA256
  }
} catch { $failed += 'HP' }
try {
  $f = Join-Path $tmp 'lenovo.xml'; Invoke-WebRequest 'https://download.lenovo.com/cdrt/td/catalogv2.xml' -OutFile $f -UseBasicParsing
  $x = New-Object Xml.XmlDocument; $x.Load($f)
  foreach ($m in $x.ModelList.Model) {
    $ids = @($m.Types.Type) -join ','
    foreach ($s in @($m.SCCM)) { if ($s) { Add 'Lenovo' ($(if ($m.name -match '^Lenovo') { $m.name } else { "Lenovo $($m.name)" })) $ids ("Windows $($s.os -replace '^win') $($s.version -replace '^\*$')".Trim()) $s.date 0 $s.'#text' $s.crc } }
  }
} catch { $failed += 'Lenovo' }
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
if (-not $list.Count) { Emit 'error' 'Nie udało się pobrać katalogów producentów. Sprawdź internet.'; exit 1 }
[IO.File]::WriteAllText((Join-Path $r.dir 'catalog.json'), (ConvertTo-Json @($list) -Depth 3 -Compress), (New-Object Text.UTF8Encoding($false)))
Emit 'result' ([ordered]@{ count = $list.Count; failed = @($failed) })
