using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Management;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

internal static class Taskbar
{
    private const string AppId = "CentralComputer.CentralStudio";
    private static readonly Guid AppPropertySet = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");

    [StructLayout(LayoutKind.Sequential, Pack = 4)]
    private struct PropertyKey
    {
        public Guid Format;
        public uint Id;
    }

    [StructLayout(LayoutKind.Explicit)]
    private struct PropertyValue
    {
        [FieldOffset(0)] public ushort Type;
        [FieldOffset(8)] public IntPtr Text;
        [FieldOffset(16)] public IntPtr Padding;
    }

    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPropertyStore
    {
        void GetCount(out uint count);
        void GetAt(uint index, out PropertyKey key);
        void GetValue(ref PropertyKey key, out PropertyValue value);
        void SetValue(ref PropertyKey key, ref PropertyValue value);
        void Commit();
    }

    private delegate bool EnumCallback(IntPtr window, IntPtr state);
    [DllImport("user32.dll")] private static extern bool EnumWindows(EnumCallback callback, IntPtr state);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr window, StringBuilder title, int capacity);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr LoadImage(IntPtr module, string name, uint type, int width, int height, uint flags);
    [DllImport("user32.dll")] private static extern IntPtr SendMessageTimeout(IntPtr window, uint message, IntPtr kind, IntPtr icon, uint flags, uint timeout, out IntPtr result);
    [DllImport("shell32.dll")] private static extern int SHGetPropertyStoreForWindow(IntPtr window, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);

    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length != 1) return 1;
        string app = AppDomain.CurrentDomain.BaseDirectory;
        string icon = Path.Combine(app, "Central.ico");
        string launcher = Path.Combine(app, "Buka Central Studio.vbs");
        string profileArg = "--user-data-dir=" + args[0];
        for (int attempt = 0; attempt < 30; attempt++)
        {
            try
            {
                IntPtr window = FindWindowForProfile(profileArg);
                if (window != IntPtr.Zero)
                {
                    SetTaskbarIdentity(window, icon, launcher);
                    SetWindowIcon(window, icon, 16, 0);
                    SetWindowIcon(window, icon, 32, 1);
                    return 0;
                }
            }
            catch (COMException) { }
            catch (ManagementException) { }
            Thread.Sleep(350);
        }
        return 2;
    }

    private static IntPtr FindWindowForProfile(string profileArg)
    {
        var processes = new HashSet<uint>();
        using (var search = new ManagementObjectSearcher("SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name='msedge.exe'"))
        using (var matches = search.Get())
        {
            foreach (ManagementObject process in matches)
            using (process)
            {
                var command = process["CommandLine"] as string;
                if (command != null && command.IndexOf(profileArg, StringComparison.OrdinalIgnoreCase) >= 0)
                    processes.Add((uint)process["ProcessId"]);
            }
        }
        IntPtr match = IntPtr.Zero;
        EnumWindows(delegate(IntPtr window, IntPtr state)
        {
            uint pid;
            GetWindowThreadProcessId(window, out pid);
            if (!processes.Contains(pid) || !IsWindowVisible(window)) return true;
            var title = new StringBuilder(256);
            GetWindowText(window, title, title.Capacity);
            if (!title.ToString().StartsWith("Central Studio", StringComparison.Ordinal)) return true;
            match = window;
            return false;
        }, IntPtr.Zero);
        return match;
    }

    private static void SetTaskbarIdentity(IntPtr window, string icon, string launcher)
    {
        Guid iid = typeof(IPropertyStore).GUID;
        IPropertyStore store;
        Marshal.ThrowExceptionForHR(SHGetPropertyStoreForWindow(window, ref iid, out store));
        try
        {
            string wscript = Path.Combine(Environment.SystemDirectory, "wscript.exe");
            SetText(store, 2, "\"" + wscript + "\" \"" + launcher + "\"");
            SetText(store, 3, icon + ",0");
            SetText(store, 5, AppId);
            store.Commit();
        }
        finally { Marshal.ReleaseComObject(store); }
    }

    private static void SetText(IPropertyStore store, uint id, string text)
    {
        var key = new PropertyKey { Format = AppPropertySet, Id = id };
        var value = new PropertyValue { Type = 31, Text = Marshal.StringToCoTaskMemUni(text) };
        try { store.SetValue(ref key, ref value); }
        finally { Marshal.FreeCoTaskMem(value.Text); }
    }

    private static void SetWindowIcon(IntPtr window, string path, int size, int kind)
    {
        IntPtr icon = LoadImage(IntPtr.Zero, path, 1, size, size, 0x10);
        if (icon == IntPtr.Zero) return;
        IntPtr previous;
        SendMessageTimeout(window, 0x0080, new IntPtr(kind), icon, 2, 1500, out previous);
    }
}
