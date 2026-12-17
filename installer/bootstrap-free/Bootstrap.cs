using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Central Studio Setup")]
[assembly: AssemblyProduct("Central Studio")]
[assembly: AssemblyCompany("Central Computer")]
[assembly: AssemblyVersion("1.0.30.0")]
[assembly: AssemblyFileVersion("1.0.30.0")]
[assembly: AssemblyInformationalVersion("1.0.30")]

internal static class Bootstrap {
    const string Version = "1.0.30";
    const string Registration = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\CentralStudio.Desktop_is1";
    const string Uninstaller = "Central Studio Uninstall.exe";
    static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    static readonly string Root = Path.Combine(Local, "Central Studio");
    static readonly string App = Path.Combine(Root, "App");
    static readonly string Start = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Central Studio", "Central Studio.lnk");
    static readonly string Desktop = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Central Studio.lnk");
    static readonly string[] Final = {
      "app.js", "Buka Central Studio.vbs", "Central.ico", "CentralTaskbar.exe", "company-profile.mjs",
      "desktop.mjs", "hermes-control.mjs", "index.html", "patch-update.mjs", "server.mjs", "style.css",
      "updater.mjs", "version.json", "patch-manifest.json", "stop-server.ps1",
      "Kebijakan Privasi.txt", "selected-model.txt", Uninstaller
    };
    static readonly string[] Embed = Final.Take(12).Select(x => "app/" + x).Concat(new[] {
        "version.json", "patch-manifest.json", "stop-server.ps1", "privacy-id.txt",
        "setup.ps1", "config.yaml", "SOUL.md", "Modelfile" }).ToArray();

    [STAThread] static void Main(string[] args) {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {
            CheckWindows();
            if (args.Length == 1 && args[0] == "--uninstall") {
                if (MessageBox.Show("Copot Central Studio? Riwayat, pengaturan, dan model Ollama tetap disimpan.",
                    "Copot Central Studio", MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes)
                    StageRemoval();
            } else if (args.Length == 2 && args[0] == "--finish-uninstall") {
                int oldId;
                if (!int.TryParse(args[1], out oldId) || oldId <= 0) throw new InvalidDataException("ID pencopotan tidak valid.");
                try { using (var old = Process.GetProcessById(oldId)) if (!old.WaitForExit(8000)) throw new IOException("Tutup Central Studio sebelum mencopot."); }
                catch (ArgumentException) {}
                Uninstall();
                MessageBox.Show("Central Studio telah dicopot. Data dan model tidak dihapus.", "Central Studio");
            } else if (args.Length == 0) {
                using (var gate = new Mutex(false, "Local\\CentralStudioFreeInstaller")) {
                    bool acquired;
                    try { acquired = gate.WaitOne(0); } catch (AbandonedMutexException) { acquired = true; }
                    if (!acquired) throw new IOException("Pemasang Central Studio sudah terbuka.");
                    try { Application.Run(new Wizard()); } finally { gate.ReleaseMutex(); }
                }
            } else throw new ArgumentException("Opsi pemasang tidak dikenal.");
        } catch (Exception e) { MessageBox.Show(e.Message, "Central Studio", MessageBoxButtons.OK, MessageBoxIcon.Error); }
    }

    static void CheckWindows() {
        if (Environment.OSVersion.Version.Major < 10 || !Environment.Is64BitOperatingSystem)
            throw new PlatformNotSupportedException("Central Studio memerlukan Windows 10/11 64-bit.");
        if (String.IsNullOrWhiteSpace(Local) || Local.StartsWith("\\", StringComparison.Ordinal) ||
            new DriveInfo(Path.GetPathRoot(Local)).DriveType != DriveType.Fixed)
            throw new IOException("Penyimpanan lokal Windows diperlukan.");
        SafeParents(App);
    }
    static void SafeParents(string path) {
        while (!String.IsNullOrEmpty(path)) {
            if ((Directory.Exists(path) || File.Exists(path)) &&
                (File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
                throw new IOException("Pemasang tidak mengikuti tautan sistem file: " + path);
            path = Path.GetDirectoryName(path);
        }
    }
    static void EnsureFixedPath(string path) {
        if (String.IsNullOrWhiteSpace(path) || path.StartsWith("\\", StringComparison.Ordinal) ||
            new DriveInfo(Path.GetPathRoot(path)).DriveType != DriveType.Fixed)
            throw new IOException("Tujuan pintasan harus berada pada disk lokal.");
        SafeParents(path);
    }
    static Stream Payload() {
        var data = typeof(Bootstrap).Assembly.GetManifestResourceStream("CentralStudioPayload");
        if(data == null) throw new InvalidDataException("Paket pemasangan tidak lengkap.");
        return data;
    }
    static string Privacy() {
        using (var zip = new ZipArchive(Payload(), ZipArchiveMode.Read))
        using (var r = new StreamReader(zip.GetEntry("privacy-id.txt").Open(), Encoding.UTF8))
            return r.ReadToEnd();
    }
    static void Extract(string stage) {
        var needed = new HashSet<string>(Embed, StringComparer.Ordinal);
        using (var zip = new ZipArchive(Payload(), ZipArchiveMode.Read)) {
            if (zip.Entries.Sum(e => e.Length) > 16 * 1024 * 1024) throw new InvalidDataException("Paket melebihi batas ukuran.");
            foreach (var e in zip.Entries) {
                if (!needed.Remove(e.FullName)) throw new InvalidDataException("Berkas paket tidak dikenal atau berulang.");
                var target = Path.Combine(stage, e.FullName.Replace('/', Path.DirectorySeparatorChar));
                Directory.CreateDirectory(Path.GetDirectoryName(target));
                e.ExtractToFile(target);
            }
            if (needed.Count != 0) throw new InvalidDataException("Ada berkas pemasangan yang hilang.");
        }
    }
    static string Quote(string s) { return "\"" + s + "\""; }
    static string Ps { get { return Path.Combine(Environment.SystemDirectory, "WindowsPowerShell", "v1.0", "powershell.exe"); } }
    static int RunScript(string script, string args, string working, Action<string> stdout, Action<string> stderr) {
        var start = new ProcessStartInfo(Ps, "-NoLogo -NoProfile -ExecutionPolicy Bypass -File " + Quote(script) + " " + args) {
          UseShellExecute=false, CreateNoWindow=true, RedirectStandardOutput=true, RedirectStandardError=true,
          WorkingDirectory=working
        };
        using (var proc = new Process {StartInfo = start}) {
            proc.OutputDataReceived += (s,e) => { if (e.Data != null && stdout != null) stdout(e.Data); };
            proc.ErrorDataReceived += (s,e) => { if (e.Data != null && stderr != null) stderr(e.Data); };
            proc.Start();
            proc.BeginOutputReadLine();
            proc.BeginErrorReadLine();
            proc.WaitForExit();
            return proc.ExitCode;
        }
    }
    static void StopServer() {
        var script = Path.Combine(App, "stop-server.ps1");
        SafeParents(script);
        if (File.Exists(script) && RunScript(script, "-AppPath " + Quote(App), App, null, null) != 0)
            throw new IOException("Server Central Studio belum bisa dihentikan. Tutup Central Studio lalu coba lagi.");
    }
    static void StageRemoval() {
        var path = Path.GetFullPath(typeof(Bootstrap).Assembly.Location);
        if (!String.Equals(path, Path.Combine(App, Uninstaller), StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Untuk mencopot, gunakan Settings > Apps > Central Studio.");
        var copy = Path.Combine(Root, "Central Studio Removal " + Guid.NewGuid().ToString("N") + ".exe");
        File.Copy(path, copy, false);
        Process.Start(new ProcessStartInfo(copy, "--finish-uninstall " + Process.GetCurrentProcess().Id) {UseShellExecute=false});
    }
    static void Uninstall() {
        StopServer();
        foreach (var f in Final) {
            var path = Path.Combine(App,f);
            SafeParents(path);
            if (File.Exists(path)) File.Delete(path);
        }
        foreach (var link in new[] {Start,Desktop}) {
            if (!File.Exists(link)) continue;
            EnsureFixedPath(link);
            if (OwnShortcut(link)) File.Delete(link);
        }
        using (var key = Registry.CurrentUser.OpenSubKey(Registration)) {
            if (key != null && String.Equals(key.GetValue("InstallLocation") as string, App, StringComparison.OrdinalIgnoreCase))
                Registry.CurrentUser.DeleteSubKeyTree(Registration, false);
        }
    }
    static bool OwnShortcut(string location) {
        var kind = Type.GetTypeFromProgID("WScript.Shell");
        if (kind == null) throw new IOException("Pintasan Windows tidak tersedia.");
        dynamic shell = Activator.CreateInstance(kind);
        dynamic link = shell.CreateShortcut(location);
        string arguments = (string)link.Arguments;
        return String.Equals(arguments, Quote(Path.Combine(App,"Buka Central Studio.vbs")), StringComparison.OrdinalIgnoreCase);
    }
    static void MakeShortcut(string location) {
        EnsureFixedPath(location);
        if (File.Exists(location) && !OwnShortcut(location)) throw new IOException("Pintasan lain memakai nama Central Studio.");
        Directory.CreateDirectory(Path.GetDirectoryName(location));
        var kind = Type.GetTypeFromProgID("WScript.Shell");
        if (kind == null) throw new IOException("Pintasan Windows tidak tersedia.");
        dynamic shell = Activator.CreateInstance(kind);
        dynamic link = shell.CreateShortcut(location);
        link.TargetPath = Path.Combine(Environment.SystemDirectory, "wscript.exe");
        link.Arguments = Quote(Path.Combine(App, "Buka Central Studio.vbs"));
        link.WorkingDirectory = App;
        link.IconLocation = Path.Combine(App, "Central.ico") + ",0";
        link.Description = "Central Studio";
        link.Save();
    }
    static void Register() {
        using (var key = Registry.CurrentUser.CreateSubKey(Registration)) {
            key.SetValue("DisplayName", "Central Studio");
            key.SetValue("DisplayVersion", Version);
            key.SetValue("Publisher", "Central Computer");
            key.SetValue("DisplayIcon", Path.Combine(App, "Central.ico"));
            key.SetValue("InstallLocation", App);
            key.SetValue("UninstallString", Quote(Path.Combine(App, Uninstaller)) + " --uninstall");
            key.SetValue("NoModify", 1);
            key.SetValue("NoRepair", 1);
        }
    }
    static bool Install(int model, bool desktop, IProgress<Tuple<int,string>> progress) {
        Action<int,string> report = (n,s) => progress.Report(Tuple.Create(n,s));
        foreach (var f in Final) SafeParents(Path.Combine(App,f));
        EnsureFixedPath(Start);
        if (desktop) EnsureFixedPath(Desktop);
        var stage = Path.Combine(Root, ".setup-" + Guid.NewGuid().ToString("N"));
        var saved = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        var written = new List<string>();
        var touched = new List<string>();
        var shortcuts = desktop ? new[] {Start, Desktop} : new[] {Start};
        var registryValues = new Dictionary<string,Tuple<object,RegistryValueKind>>(StringComparer.OrdinalIgnoreCase);
        bool registryChanged = false;
        bool preserveStage = false;
        try {
            Directory.CreateDirectory(stage);
            report(-1, "Menyiapkan berkas pemasang...");
            Extract(stage);
            var latestError = new Queue<string>();
            string[] sizes = {"2b","4b","9b"};
            var code = RunScript(Path.Combine(stage,"setup.ps1"), "-ModelSize " + sizes[model], stage, line => {
                const string marker = "CENTRAL_PROGRESS: ";
                if (!line.StartsWith(marker, StringComparison.Ordinal)) return;
                string data = line.Substring(marker.Length);
                int separator = data.IndexOf('|');
                int percent;
                if (separator < 0 || !Int32.TryParse(data.Substring(0,separator), out percent)) return;
                report(percent < 0 || percent > 100 ? -1 : percent, data.Substring(separator+1));
            }, line => { if (!String.IsNullOrWhiteSpace(line)) { if (latestError.Count == 4) latestError.Dequeue(); latestError.Enqueue(line.Trim()); } });
            if (code != 0) throw new IOException("Penyiapan dependensi gagal (kode " + code + "). " + String.Join(" ", latestError));
            var stagedPending = Path.Combine(stage,"pending-model.txt");
            var targetPending = Path.Combine(App,"pending-model.txt");
            var modelDeferred = File.Exists(stagedPending);
            if (modelDeferred) {
                var expected = "qwen3.5:" + sizes[model];
                if (!String.Equals(File.ReadAllText(stagedPending,Encoding.ASCII).Trim(), expected, StringComparison.Ordinal))
                    throw new InvalidDataException("Penanda unduhan model tidak sesuai pilihan.");
                SafeParents(targetPending);
            }
            report(-1, "Menyiapkan pembaruan file aplikasi...");
            StopServer();
            Directory.CreateDirectory(App);
            var backup = Path.Combine(stage, "backup");
            Directory.CreateDirectory(backup);
            var pendingFiles = modelDeferred ? new[] {targetPending} : new string[0];
            foreach (var dest in Final.Select(f => Path.Combine(App,f)).Concat(shortcuts).Concat(pendingFiles)) {
                if (File.Exists(dest)) {
                    SafeParents(dest);
                    var old = Path.Combine(backup, saved.Count.ToString());
                    File.Copy(dest, old, false);
                    saved.Add(dest, old);
                }
            }
            using(var key=Registry.CurrentUser.OpenSubKey(Registration)) if(key != null)
              foreach(var name in key.GetValueNames()) registryValues.Add(name,Tuple.Create(key.GetValue(name,null,RegistryValueOptions.DoNotExpandEnvironmentNames),key.GetValueKind(name)));
            for (int i = 0; i < Final.Length; i++) {
                var name = Final[i];
                var target = Path.Combine(App,name);
                string source;
                if (name == Uninstaller) source = typeof(Bootstrap).Assembly.Location;
                else if (name == "Kebijakan Privasi.txt") source = Path.Combine(stage,"privacy-id.txt");
                else if (i < 12) source = Path.Combine(stage,"app",name);
                else source = Path.Combine(stage,name);
                report(i * 100 / Final.Length, "Memasang file aplikasi: " + (i * 100 / Final.Length) + "%.");
                var temp = Path.Combine(stage, "write-" + i);
                File.Copy(source,temp,false);
                if (File.Exists(target)) File.Replace(temp, target, null);
                else File.Move(temp,target);
                written.Add(target);
            }
            report(100, "File aplikasi terpasang: 100%.");
            foreach (var shortcut in shortcuts) {
                if (File.Exists(shortcut) && !OwnShortcut(shortcut)) throw new IOException("Nama pintasan sudah dipakai aplikasi lain.");
                touched.Add(shortcut);
                MakeShortcut(shortcut);
            }
            registryChanged = true;
            Register();
            if (modelDeferred) {
                if (File.Exists(targetPending)) File.Replace(stagedPending,targetPending,null);
                else File.Move(stagedPending,targetPending);
                written.Add(targetPending);
            }
            return modelDeferred;
        } catch {
            foreach (var dest in written.Concat(touched).Reverse()) try {
              if (saved.ContainsKey(dest)) File.Copy(saved[dest],dest,true);
              else if(File.Exists(dest)) File.Delete(dest);
            } catch { preserveStage = true; }
            if(registryChanged) try {
              if(registryValues.Count==0) Registry.CurrentUser.DeleteSubKeyTree(Registration,false);
              else using(var key=Registry.CurrentUser.CreateSubKey(Registration)) {
                foreach(var name in key.GetValueNames()) if(!registryValues.ContainsKey(name)) key.DeleteValue(name,false);
                foreach(var pair in registryValues) key.SetValue(pair.Key,pair.Value.Item1,pair.Value.Item2);
              }
            } catch { preserveStage = true; }
            if(preserveStage) throw new IOException("Pemasangan gagal dan pemulihan tidak lengkap. Cadangan disimpan di " + stage + ".");
            throw;
        } finally {
            if (!preserveStage) try { if(Directory.Exists(stage)) Directory.Delete(stage,true); } catch (IOException) {}
        }
    }
    sealed class Wizard : Form {
        readonly CheckBox accept = new CheckBox { Text = "Saya setuju dan ingin memasang", AutoSize = true };
        readonly CheckBox desktop = new CheckBox { Text = "Buat pintasan di desktop", AutoSize = true };
        readonly ComboBox model = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Width = 395 };
        readonly Label status = new Label { AutoSize=false, Dock=DockStyle.Fill, TextAlign=ContentAlignment.MiddleLeft };
        readonly ProgressBar progress = new ProgressBar { Dock=DockStyle.Fill, Visible=false, Minimum=0, Maximum=100 };
        readonly Button install = new Button { Text="Pasang", Width=120, Enabled=false, Dock=DockStyle.Right, Margin=new Padding(0) };
        bool busy;
        public Wizard() {
            SuspendLayout();
            Text = "Central Studio " + Version + " | Pemasangan";
            StartPosition = FormStartPosition.CenterScreen;
            Font = SystemFonts.MessageBoxFont;
            AutoScaleDimensions = new SizeF(96, 96);
            AutoScaleMode = AutoScaleMode.Dpi;
            ClientSize = new Size(665, 510);
            MinimumSize = new Size(480, 420);
            var layout = new TableLayoutPanel { Dock=DockStyle.Fill, Padding=new Padding(16), ColumnCount=1, RowCount=8, GrowStyle=TableLayoutPanelGrowStyle.FixedSize };
            layout.SuspendLayout();
            layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
            layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
            layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
            layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 48));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 22));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 52));

            var title = new Label { Text="Kebijakan Privasi dan Pilihan Model Lokal", Font=new Font(Font, FontStyle.Bold), AutoSize=true };
            var privacy = new TextBox { Text=Privacy().Replace("\r\n", "\n").Replace("\r", "\n").Replace("\n", "\r\n"),
                ReadOnly=true, Multiline=true, ScrollBars=ScrollBars.Vertical, Dock=DockStyle.Fill, WordWrap=true };
            model.Dock = DockStyle.Top;
            model.DropDownWidth = 300;
            var footer = new Panel { Dock=DockStyle.Fill, Margin=new Padding(0), Padding=new Padding(0, 7, 0, 5) };
            footer.Controls.Add(install);
            layout.Controls.Add(title, 0, 0);
            layout.Controls.Add(privacy, 0, 1);
            layout.Controls.Add(accept, 0, 2);
            layout.Controls.Add(model, 0, 3);
            layout.Controls.Add(desktop, 0, 4);
            layout.Controls.Add(status, 0, 5);
            layout.Controls.Add(progress, 0, 6);
            layout.Controls.Add(footer, 0, 7);
            Controls.Add(layout);
            AcceptButton = install;
            layout.ResumeLayout(false);
            ResumeLayout(true);

            model.Items.AddRange(new object[] {"Ringan - Qwen3.5 2B (2,7–3,1 GB)", "Sedang - Qwen3.5 4B (3,3–4,0 GB)", "Besar - Qwen3.5 9B (6,6–7,6 GB)"});
            model.SelectedIndex=1;
            var previous = Path.Combine(App,"selected-model.txt");
            SafeParents(previous);
            if(File.Exists(previous)) {
                var old = File.ReadAllText(previous).Trim();
                if(old.EndsWith(":2b",StringComparison.OrdinalIgnoreCase)) model.SelectedIndex=0;
                if(old.EndsWith(":9b",StringComparison.OrdinalIgnoreCase)) model.SelectedIndex=2;
            }
            accept.CheckedChanged += (s,e) => install.Enabled=accept.Checked && !busy;
            install.Click += async (s,e) => {
                if (install.Text == "Selesai") { Close(); return; }
                if (!accept.Checked || busy) return;
                busy=true; accept.Enabled=false; model.Enabled=false; desktop.Enabled=false; install.Enabled=false;
                progress.Visible=true;
                var selected = model.SelectedIndex;
                var addDesktop = desktop.Checked;
                var observer = new Progress<Tuple<int,string>>(p => { if(!busy)return; UpdateProgress(p.Item1,p.Item2); });
                try {
                    var modelDeferred = await Task.Run(()=> Install(selected,addDesktop,observer));
                    UpdateProgress(100, modelDeferred
                        ? "Central Studio terpasang. Buka dari menu Start untuk melanjutkan unduhan model saat online."
                        : "Central Studio siap. Buka dari menu Start.");
                    install.Text="Selesai";
                    install.Enabled=true;
                } catch(Exception x) {
                    progress.Visible=false; status.Text="Pemasangan belum selesai.";
                    MessageBox.Show(this,x.Message,"Pemasangan gagal",MessageBoxButtons.OK,MessageBoxIcon.Error);
                    accept.Enabled=true; model.Enabled=true; desktop.Enabled=true; install.Enabled=accept.Checked;
                } finally {busy=false;}
            };
            FormClosing += (s,e) => { if (busy) e.Cancel=true; };
        }
        void UpdateProgress(int n,string s) {
            progress.Style=n<0 ? ProgressBarStyle.Marquee : ProgressBarStyle.Continuous;
            if(n>=0) progress.Value=n;
            status.Text=s;
        }
    }
}
