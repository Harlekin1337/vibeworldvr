# Der Draht zum Gespraech: liest nur, wie laut Claude und das Mikrofon gerade sind. Es wird kein Ton aufgenommen, gespeichert oder gesendet.
# Das Gespraech ist das Programm (Claude oder ein Browser), das gerade das Mikrofon benutzt. Der eigene Browser des Raums zaehlt nicht mit.
# Ausgabe: etwa 25 Zeilen je Sekunde "anruf rede mikro programm". Mit -Diagnose einmal alle Tonquellen als Liste, dann Ende.
param([switch]$Diagnose, [int]$Vater = 0)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -TypeDefinition @'
using System; using System.Collections.Generic; using System.Diagnostics; using System.Globalization; using System.Runtime.InteropServices;
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface DrDev { [PreserveSig] int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); [PreserveSig] int OpenPropertyStore(int m, out IntPtr p); [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string s); [PreserveSig] int GetState(out int s); }
[Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface DrColl { [PreserveSig] int GetCount(out int c); [PreserveSig] int Item(int i, out DrDev d); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface DrEnum { [PreserveSig] int EnumAudioEndpoints(int flow, int mask, out DrColl c); }
[Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface DrMgr { [PreserveSig] int a(IntPtr g, int f, out IntPtr o); [PreserveSig] int b(IntPtr g, int f, out IntPtr o); [PreserveSig] int GetSessionEnumerator(out DrSess s); }
[Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface DrSess { [PreserveSig] int GetCount(out int n); [PreserveSig] int GetSession(int i, [MarshalAs(UnmanagedType.IUnknown)] out object s); }
[Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface DrCtl { [PreserveSig] int GetState(out int s); [PreserveSig] int c1(out IntPtr p); [PreserveSig] int c2(IntPtr p, IntPtr g); [PreserveSig] int c3(out IntPtr p); [PreserveSig] int c4(IntPtr p, IntPtr g); [PreserveSig] int c5(out Guid g); [PreserveSig] int c6(IntPtr p, IntPtr g); [PreserveSig] int c7(IntPtr p); [PreserveSig] int c8(IntPtr p); [PreserveSig] int d1(out IntPtr p); [PreserveSig] int d2(out IntPtr p); [PreserveSig] int GetProcessId(out uint pid); }
[Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface DrMeter { [PreserveSig] int GetPeakValue(out float p); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class DrEnumr { }
public class DrQuelle { public bool Mikro; public uint Pid; public string Name; public DrCtl Ctl; public DrMeter Eigen, Geraet; public bool Raus; }
public static class Draht {
  static DrEnum alle = (DrEnum)(new DrEnumr()); public static List<DrQuelle> Liste = new List<DrQuelle>(); public static HashSet<uint> Raus = new HashSet<uint>(), Bekannt = new HashSet<uint>();
  static readonly HashSet<string> Darf = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "claude", "chrome", "msedge", "msedgewebview2", "firefox", "brave", "opera", "vivaldi" };
  static T Hol<T>(DrDev d) where T : class { var g = typeof(T).GUID; object o; return d.Activate(ref g, 23, IntPtr.Zero, out o) == 0 ? o as T : null; }
  public static uint[] Suche() { var l = new List<DrQuelle>(); var neu = new List<uint>();
    for (int f = 0; f < 2; f++) { DrColl c; int n; if (alle.EnumAudioEndpoints(f, 1, out c) != 0 || c == null) continue; c.GetCount(out n);
      for (int i = 0; i < n; i++) try { DrDev d; if (c.Item(i, out d) != 0) continue; var m = Hol<DrMgr>(d); if (m == null) continue; var g = Hol<DrMeter>(d); DrSess s; if (m.GetSessionEnumerator(out s) != 0) continue; int k; s.GetCount(out k);
        for (int j = 0; j < k; j++) { object o; if (s.GetSession(j, out o) != 0) continue; var q = o as DrCtl; if (q == null) continue; uint pid; q.GetProcessId(out pid); if (pid == 0) continue; string name; try { name = Process.GetProcessById((int)pid).ProcessName; } catch { continue; }
          l.Add(new DrQuelle { Mikro = f == 1, Pid = pid, Name = name, Ctl = q, Eigen = o as DrMeter, Geraet = g }); if (Darf.Contains(name) && !Bekannt.Contains(pid)) neu.Add(pid); } } catch { } }
    Liste = l; return neu.ToArray(); }
  static float P(DrMeter m) { float v; return m != null && m.GetPeakValue(out v) == 0 ? v : 0f; }
  static bool An(DrQuelle q) { int s; return q.Ctl.GetState(out s) == 0 && s == 1; }
  static string Z(float v) { return v.ToString("0.0000", CultureInfo.InvariantCulture); }
  public static string Miss() { string wer = null; float mik = 0, rede = 0; foreach (var q in Liste) if (q.Mikro && Darf.Contains(q.Name) && !Raus.Contains(q.Pid) && An(q)) { if (wer == null || q.Name.ToLowerInvariant() == "claude") wer = q.Name; mik = Math.Max(mik, P(q.Geraet)); }
    if (wer == null) return "0 0 0 -"; foreach (var q in Liste) if (!q.Mikro && q.Name == wer && !Raus.Contains(q.Pid) && An(q)) rede = Math.Max(rede, P(q.Eigen)); return "1 " + Z(rede) + " " + Z(mik) + " " + wer; }
  public static string[] Zeige() { var a = new List<string>(); foreach (var q in Liste) a.Add((q.Mikro ? "MIKRO " : "TON   ") + q.Name + " pid=" + q.Pid + (An(q) ? " aktiv" : " ruht") + " eigen=" + Z(P(q.Eigen)) + " geraet=" + Z(P(q.Geraet)) + (Raus.Contains(q.Pid) ? " RAUM(zaehlt nicht)" : "")); return a.ToArray(); }
}
'@
function Suche { foreach ($p in [Draht]::Suche()) { # the browser of the room itself is recognised by its own profile folder
  $z = Get-CimInstance Win32_Process -Filter "ProcessId=$p" -ErrorAction SilentlyContinue; $t = "$($z.CommandLine)"; if ($z) { $t += ' ' + (Get-CimInstance Win32_Process -Filter "ProcessId=$($z.ParentProcessId)" -ErrorAction SilentlyContinue).CommandLine }
  if ($t -match [regex]::Escape($PSScriptRoot)) { [void][Draht]::Raus.Add([uint32]$p) }; [void][Draht]::Bekannt.Add([uint32]$p) } }
if ($Diagnose) { Suche; 1..40 | ForEach-Object { [Draht]::Miss(); Start-Sleep -Milliseconds 100 }; [Draht]::Zeige(); exit }
$n = 0
while ($true) { try { if ($n % 40 -eq 0) { Suche; if ($Vater -and -not (Get-Process -Id $Vater -ErrorAction SilentlyContinue)) { exit } }; [Console]::Out.WriteLine([Draht]::Miss()) } catch { [Console]::Out.WriteLine('0 0 0 -') }; $n++; Start-Sleep -Milliseconds 35 }
