# Prawdziwe cofanie na Windowsie: sztuczne urządzenie i dwa puste, podpisane na miejscu sterowniki (tylko jednorazowa maszyna GitHub).
$ErrorActionPreference = 'Stop'
if (-not $env:GITHUB_ACTIONS) { throw 'Ten test zmienia certyfikaty i sterowniki. Uruchamiaj go tylko na maszynie GitHub.' }
$ps = Join-Path $PSScriptRoot '..\desktop\lib\ps'; $tmp = Join-Path $env:RUNNER_TEMP 'dp-undo'; [void](New-Item -ItemType Directory -Force $tmp)
. (Join-Path $ps 'common.ps1')
function Ok($c, $w) { if (-not $c) { throw "BŁĄD: $w" }; Write-Host "ok  $w" }
function Undo($in) {
  $o = $in | ConvertTo-Json -Compress | powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $ps 'undo.ps1') | ForEach-Object { $_ | ConvertFrom-Json }
  Write-Host "    $($o | ConvertTo-Json -Compress)"; $o.d
}
$cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject 'CN=Drivers CI' -CertStoreLocation Cert:\LocalMachine\My
$cer = Join-Path $tmp 'ci.cer'; [void](Export-Certificate -Cert $cert -FilePath $cer)
foreach ($s in 'Root', 'TrustedPublisher') { [void](Import-Certificate -FilePath $cer -CertStoreLocation "Cert:\LocalMachine\$s") }
function New-Driver($name, $ver, $date) {
  $dir = Join-Path $tmp $name; [void](New-Item -ItemType Directory -Force $dir)
  @"
[Version]
Signature="`$WINDOWS NT`$"
Class=System
ClassGuid={4d36e97d-e325-11ce-bfc1-08002be10318}
Provider=%P%
DriverVer=$date,$ver
CatalogFile=paker.cat
PnpLockdown=1
[Manufacturer]
%P%=M,NTamd64
[M.NTamd64]
%D%=I,ROOT\PAKERTEST
[I.NT]
[I.NT.Services]
AddService=,2
[Strings]
P="Drivers CI"
D="Drivers CI test $ver"
"@ | Set-Content -Encoding ascii (Join-Path $dir 'paker.inf')
  [void](New-FileCatalog -Path (Join-Path $dir 'paker.inf') -CatalogFilePath (Join-Path $dir 'paker.cat') -CatalogVersion 2)
  $sig = Set-AuthenticodeSignature (Join-Path $dir 'paker.cat') $cert -HashAlgorithm SHA256
  if ($sig.Status -ne 'Valid') { throw "podpis: $($sig.StatusMessage)" }
  $dir
}
function Add-Driver($dir) { $t = & $pnputil /add-driver (Join-Path $dir 'paker.inf') /install; if ($LASTEXITCODE -notin 0, 259, 3010) { throw "pnputil $LASTEXITCODE $t" } }
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class PakerDev {
  [StructLayout(LayoutKind.Sequential)] struct D { public int size; public Guid cls; public uint inst; public IntPtr r; }
  [DllImport("setupapi", SetLastError = true)] static extern IntPtr SetupDiCreateDeviceInfoList(ref Guid g, IntPtr h);
  [DllImport("setupapi", SetLastError = true, CharSet = CharSet.Unicode, EntryPoint = "SetupDiCreateDeviceInfoW")] static extern bool Create(IntPtr s, string n, ref Guid g, string d, IntPtr h, int f, ref D o);
  [DllImport("setupapi", SetLastError = true, CharSet = CharSet.Unicode, EntryPoint = "SetupDiSetDeviceRegistryPropertyW")] static extern bool Prop(IntPtr s, ref D o, int p, byte[] b, int n);
  [DllImport("setupapi", SetLastError = true)] static extern bool SetupDiCallClassInstaller(int f, IntPtr s, ref D o);
  static void C(bool ok) { if (!ok) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error()); }
  public static void Add(string name, string hw) {
    Guid g = new Guid("4d36e97d-e325-11ce-bfc1-08002be10318"); IntPtr s = SetupDiCreateDeviceInfoList(ref g, IntPtr.Zero);
    D o = new D(); o.size = Marshal.SizeOf(typeof(D)); C(Create(s, name, ref g, null, IntPtr.Zero, 1, ref o));
    byte[] b = System.Text.Encoding.Unicode.GetBytes(hw + "\0\0"); C(Prop(s, ref o, 1, b, b.Length)); C(SetupDiCallClassInstaller(0x19, s, ref o));
  }
}
'@
[PakerDev]::Add('PAKERTEST', 'ROOT\PAKERTEST'); $dev = 'ROOT\PAKERTEST\0000'
$v1 = New-Driver 'v1' '1.0.0.0' '01/01/2023'; $v2 = New-Driver 'v2' '2.0.0.0' '01/01/2024'
Add-Driver $v1; $old = Get-DeviceInf $dev; Ok ($old -match '^oem\d+\.inf$' -and (Get-DeviceProp $dev 'DriverVersion') -eq '1.0.0.0') "stary sterownik działa ($old)"
$copy = Join-Path $tmp 'copy'; [void](New-Item -ItemType Directory -Force $copy); & $pnputil /export-driver $old $copy | Out-Null
Add-Driver $v2; $new = Get-DeviceInf $dev; Ok ($new -ne $old -and (Get-DeviceProp $dev 'DriverVersion') -eq '2.0.0.0') "nowy sterownik działa ($new)"
$in = @{ device = $dev; oldInf = $old; oldVer = '1.0.0.0'; newInf = $new; backup = $copy }

$r = Undo $in; Ok ($r.state -eq 'ok' -and (Get-DeviceProp $dev 'DriverVersion') -eq '1.0.0.0') 'cofnięcie przywraca stary sterownik'
Ok (-not (Get-WindowsDriver -Online | Where-Object Driver -eq $new)) 'nowy sterownik zniknął z Windows'

# stary pakiet usunięty z magazynu: wraca wyłącznie z naszej kopii
Add-Driver $v2; $in.newInf = Get-DeviceInf $dev; & $pnputil /delete-driver $old /force | Out-Null
$r = Undo $in; Ok ($r.state -eq 'ok' -and (Get-DeviceProp $dev 'DriverVersion') -eq '1.0.0.0') 'cofnięcie przywraca sterownik z kopii'

# brak kopii i starego pakietu: program ma to powiedzieć, a nie ogłosić sukces
Add-Driver $v2; $in.newInf = Get-DeviceInf $dev; & $pnputil /delete-driver $r.inf /force | Out-Null; $in.backup = ''
$r = Undo $in; Ok ($r.state -eq 'lost') 'brak poprzedniego sterownika jest zgłaszany'
