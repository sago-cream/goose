# Only the disposable desktop running the installed candidate gets mouse input.
param([int]$GoosePid)
$ErrorActionPreference = 'Stop'
if ($env:GOOSE_RUNNER -ne 'github-hosted' -or $env:GITHUB_ACTIONS -ne 'true') { throw 'Hosted runner required' }
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class DesktopInput {
  [StructLayout(LayoutKind.Sequential)]
  public struct Point { public int X, Y; }
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out Point pt);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Point point);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr hwnd, uint flag);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint process);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint x, uint y, uint data, UIntPtr extra);
}
'@
[Console]::WriteLine('READY')
$X, $Y, $Distance = [Console]::ReadLine().Split(' ') | ForEach-Object { [int]$_ }
$p = [DesktopInput+Point]::new()
$p.X = $X
$p.Y = $Y
if (![DesktopInput]::SetCursorPos($X, $Y)) { throw 'No interactive pointer' }
# Wait for the overlay to switch from click-through to accepting input.
for ($i=0; $i -lt 25; $i++) {
  Start-Sleep -Milliseconds 40
  $root = [DesktopInput]::GetAncestor([DesktopInput]::WindowFromPoint($p), 2)
  [uint32]$owner = 0
  [void][DesktopInput]::GetWindowThreadProcessId($root, [ref]$owner)
  if ($owner -eq $GoosePid) { break }
}
if ($owner -ne $GoosePid) {
  $actual = [DesktopInput+Point]::new()
  [void][DesktopInput]::GetCursorPos([ref]$actual)
  Get-Process -Id $owner,$GoosePid | Format-Table Id, ProcessName, MainWindowHandle
  throw "Hit at $X,$Y went to $owner instead of $GoosePid. Actual cursor at $($actual.X),$($actual.Y)"
}
try {
  [DesktopInput]::mouse_event(2,0,0,0,[UIntPtr]::Zero)
  Start-Sleep -Milliseconds 200
  for ($i=1; $i -le 12; $i++) {
    [void][DesktopInput]::SetCursorPos($X, ($Y - $i * $Distance / 12))
    Start-Sleep -Milliseconds 45
  }
  Start-Sleep -Milliseconds 200
} finally {
  [DesktopInput]::mouse_event(4,0,0,0,[UIntPtr]::Zero)
}
