// Learning Labs without internet: a small window and a small web server that hands out the folder "files" next to it.
// It only reads, and answers this computer alone until the teacher presses the button for the room.
// Written in C# 5, because the compiler that is part of Windows understands no later version.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Learning Labs")]
[assembly: AssemblyProduct("Learning Labs")]
[assembly: AssemblyVersion("0.0.0.0")] // the builder puts the version of package.json here

/// <summary>Hands out the files of one folder. Nothing outside it, nothing but reading.</summary>
class Server {
  public const string Sign = "learning-labs";
  static readonly Dictionary<string, string> Types = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) {
    { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" }, { ".css", "text/css; charset=utf-8" }, { ".json", "application/json" }, { ".webp", "image/webp" },
    { ".svg", "image/svg+xml" }, { ".png", "image/png" }, { ".jpg", "image/jpeg" }, { ".ico", "image/x-icon" }, { ".woff2", "font/woff2" }, { ".woff", "font/woff" } };
  // A class of thirty browsers with six connections each fits in.
  readonly SemaphoreSlim seats = new SemaphoreSlim(300);
  readonly List<TcpListener> doors = new List<TcpListener>();
  readonly string root;

  public Server(string folder) { root = Path.GetFullPath(folder).TrimEnd('\\') + "\\"; }

  /// <summary>Starts to answer on one address. Fails when another program has the port.</summary>
  public void Open(IPAddress address, int port) {
    var door = new TcpListener(address, port) { ExclusiveAddressUse = true }; door.Start(200); doors.Add(door);
    Run(() => { while (true) { var client = door.AcceptTcpClient(); seats.Wait(); Run(() => { try { Serve(client); } finally { client.Close(); seats.Release(); } }); } });
  }
  /// <summary>Closes every address but the first, which belongs to this computer.</summary>
  public void CloseRoom() { foreach (var door in doors.Skip(1)) door.Stop(); doors.RemoveRange(1, doors.Count - 1); }

  // A browser that hangs up, or a door that is closed, ends its thread and nothing else.
  static void Run(Action work) { new Thread(() => { try { work(); } catch (Exception) { } }) { IsBackground = true }.Start(); }

  void Serve(TcpClient client) {
    client.NoDelay = true; client.ReceiveTimeout = 15000; client.SendTimeout = 60000;
    var net = client.GetStream(); var buffer = new byte[16384]; int have = 0;
    while (true) {
      int end;
      while ((end = HeadEnd(buffer, have)) < 0) {
        if (have == buffer.Length) { Say(net, "431 Request Header Fields Too Large", false); return; }
        int n = net.Read(buffer, have, buffer.Length - have); if (n <= 0) return; have += n;
      }
      var head = Encoding.ASCII.GetString(buffer, 0, end); have -= end; Buffer.BlockCopy(buffer, end, buffer, 0, have);
      if (!Answer(net, head)) return;
    }
  }
  static int HeadEnd(byte[] b, int have) { for (int i = 3; i < have; i++) if (b[i] == 10 && b[i - 1] == 13 && b[i - 2] == 10 && b[i - 3] == 13) return i + 1; return -1; }

  /// <summary>Answers one request and says whether the connection stays open.</summary>
  bool Answer(NetworkStream net, string head) {
    var first = head.Substring(0, head.IndexOf('\r')).Split(' ');
    if (first.Length != 3 || !first[1].StartsWith("/")) { Say(net, "400 Bad Request", false); return false; }
    bool only = first[0] == "HEAD", stay = first[2] == "HTTP/1.1" && head.IndexOf("\r\nConnection: close", StringComparison.OrdinalIgnoreCase) < 0;
    if (first[0] != "GET" && !only) { Say(net, "405 Method Not Allowed", false); return false; }
    var path = Uri.UnescapeDataString(first[1].Split('?', '#')[0]);
    if (path == "/~sign") { Say(net, "200 OK", stay, Sign, only); return stay; }
    var file = Find(path); if (file == null) { Say(net, "404 Not Found", stay, "404", only); return stay; }
    using (var from = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read)) {
      string type; if (!Types.TryGetValue(Path.GetExtension(file), out type)) type = "application/octet-stream";
      // The names under "assets" change with their contents, so a browser may keep those files.
      Head(net, "200 OK", stay, type, from.Length, path.Contains("/assets/") ? "max-age=31536000, immutable" : "no-cache"); if (!only) from.CopyTo(net);
    }
    return stay;
  }
  /// <summary>The file behind a path, or null. A path that leads out of the folder has no file.</summary>
  string Find(string path) {
    if (path.IndexOfAny(new[] { '\\', ':', '\0', '*', '?', '"', '<', '>', '|' }) >= 0) return null;
    var file = Path.GetFullPath(root + path.TrimStart('/').Replace('/', '\\') + (path.EndsWith("/") ? "index.html" : ""));
    return file.StartsWith(root, StringComparison.OrdinalIgnoreCase) && File.Exists(file) ? file : null;
  }
  static void Head(NetworkStream net, string status, bool stay, string type, long length, string cache) {
    var b = Encoding.ASCII.GetBytes("HTTP/1.1 " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + length + "\r\nCache-Control: " + cache + "\r\nX-Content-Type-Options: nosniff\r\nConnection: " + (stay ? "keep-alive" : "close") + "\r\n\r\n");
    net.Write(b, 0, b.Length);
  }
  static void Say(NetworkStream net, string status, bool stay, string text = "", bool only = false) { Head(net, status, stay, "text/plain; charset=utf-8", text.Length, "no-store"); if (!only) net.Write(Encoding.ASCII.GetBytes(text), 0, text.Length); }
}

/// <summary>The window the teacher sees.</summary>
class Desk : Form {
  static readonly Color Page = Color.FromArgb(14, 14, 16), Soft = Color.FromArgb(172, 172, 182), Line = Color.FromArgb(70, 70, 78);
  readonly TableLayoutPanel box = new TableLayoutPanel { ColumnCount = 1, AutoSize = true, Padding = new Padding(30, 24, 30, 26) };
  readonly Label room = Words("", 10.5f, Soft), hint = Words("", 10.5f, Soft); readonly TextBox where = new TextBox { ReadOnly = true, BorderStyle = BorderStyle.None, BackColor = Page, ForeColor = Color.White, Font = new Font("Segoe UI", 21f, FontStyle.Bold), TextAlign = HorizontalAlignment.Center, RightToLeft = RightToLeft.No, Multiline = true, Width = 460, Visible = false };
  readonly Button share; readonly Server server; readonly int port; readonly IPAddress[] fixedRoom; bool shared;

  public Desk(Server server, int port, int wanted, IPAddress[] fixedRoom) {
    this.server = server; this.port = port; this.fixedRoom = fixedRoom;
    Text = "مختبرات التعلّم"; RightToLeft = RightToLeft.Yes; RightToLeftLayout = true; BackColor = Page; ForeColor = Color.White; AutoSize = true; AutoSizeMode = AutoSizeMode.GrowAndShrink; AutoScaleMode = AutoScaleMode.Dpi;
    FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen; Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    var open = Press("افتح الألعاب في المتصفح", true); open.Click += (s, e) => Program.Browse(port);
    share = Press("شارك مع القاعة", false); share.Click += (s, e) => { if (shared) Unshare(); else Share(); };
    var stop = Press("إيقاف", false); stop.Click += (s, e) => Close();
    int row = 0; foreach (var c in new Control[] { Words("المختبرات تعمل", 21f, Color.White, true), Words("لا تحتاج الألعاب إلى إنترنت. اترك هذه النافذة مفتوحة أثناء اللعب.", 10.5f, Soft), open, share, room, where, hint, stop }) box.Controls.Add(c, 0, row++);
    if (port != wanted) hint.Text = "المنفذ " + wanted + " مشغول ببرنامج آخر، ففُتحت الألعاب على المنفذ " + port + ". لن يظهر هنا التقدم المحفوظ من قبل.";
    Controls.Add(box); ActiveControl = open; Show(room); Show(hint);
  }
  static Label Words(string text, float size, Color color, bool bold = false) { return new Label { Text = text, AutoSize = true, MaximumSize = new Size(460, 0), ForeColor = color, Font = new Font("Segoe UI", size, bold ? FontStyle.Bold : FontStyle.Regular), Margin = new Padding(0, 0, 0, 14) }; }
  static Button Press(string text, bool main) {
    var b = new Button { Text = text, Width = 460, Height = main ? 56 : 44, FlatStyle = FlatStyle.Flat, BackColor = main ? Color.White : Page, ForeColor = main ? Color.Black : Color.White, Font = new Font("Segoe UI", main ? 13f : 11f, main ? FontStyle.Bold : FontStyle.Regular), Margin = new Padding(0, 0, 0, 12), Cursor = Cursors.Hand };
    b.FlatAppearance.BorderColor = main ? Color.White : Line; return b;
  }
  static void Show(Label l) { l.Visible = l.Text != ""; }

  void Share() {
    var open = new List<IPAddress>(); foreach (var a in fixedRoom ?? Program.Room()) try { server.Open(a, port); open.Add(a); } catch (SocketException) { }
    shared = open.Count > 0; where.Visible = shared; share.Text = shared ? "أوقف المشاركة" : "شارك مع القاعة";
    room.Text = shared ? "يكتب كل تلميذ هذا العنوان في متصفحه:" : "لا توجد شبكة على هذا الحاسوب. صِله بشبكة القاعة، ثم اضغط الزر من جديد.";
    where.Lines = open.Select(a => a + ":" + port).ToArray(); where.Height = where.Font.Height * Math.Max(1, open.Count) + 8;
    hint.Text = !shared ? "" : (open.Count > 1 ? "إذا لم يعمل العنوان الأول، فجرّبوا التالي. " : "") + "إذا سألك جدار حماية ويندوز، فاسمح لهذا البرنامج في الشبكات الخاصة فقط."; Show(room); Show(hint);
  }
  void Unshare() { server.CloseRoom(); shared = where.Visible = false; share.Text = "شارك مع القاعة"; room.Text = hint.Text = ""; Show(room); Show(hint); }

  protected override void OnFormClosing(FormClosingEventArgs e) {
    if (shared && e.CloseReason == CloseReason.UserClosing) e.Cancel = Program.Ask("ستتوقف الألعاب عند كل التلاميذ. هل تريد إيقافها؟", MessageBoxButtons.YesNo) != DialogResult.Yes;
    base.OnFormClosing(e);
  }
}

static class Program {
  /// <summary>Always the same port: browsers keep the progress of a player under the full address.</summary>
  const int Port = 8170;

  public static DialogResult Ask(string text, MessageBoxButtons buttons = MessageBoxButtons.OK) { return MessageBox.Show(text, "مختبرات التعلّم", buttons, MessageBoxIcon.None, MessageBoxDefaultButton.Button1, MessageBoxOptions.RtlReading | MessageBoxOptions.RightAlign); }
  public static void Browse(int port) { try { Process.Start("http://127.0.0.1:" + port + "/"); } catch (Exception) { Ask("تعذّر فتح المتصفح. افتحه بنفسك، ثم اكتب هذا العنوان:\n\n127.0.0.1:" + port); } }

  /// <summary>The addresses at which others in the room can reach this computer, the most likely one first.</summary>
  public static IPAddress[] Room() {
    var found = from card in NetworkInterface.GetAllNetworkInterfaces()
                where card.OperationalStatus == OperationalStatus.Up && card.NetworkInterfaceType != NetworkInterfaceType.Loopback && card.NetworkInterfaceType != NetworkInterfaceType.Tunnel
                let set = card.GetIPProperties() from a in set.UnicastAddresses where a.Address.AddressFamily == AddressFamily.InterNetwork
                let made = new[] { "Virtual", "Hyper-V", "VMware", "VPN" }.Any(w => card.Description.IndexOf(w, StringComparison.OrdinalIgnoreCase) >= 0)
                let self = a.Address.ToString().StartsWith("169.254.")
                select new { a.Address, Rank = made ? 3 : self ? 2 : set.GatewayAddresses.Count > 0 ? 0 : 1 };
    var all = found.OrderBy(f => f.Rank).ToList(); return all.Where(f => f.Rank < 3 && (f.Rank < 2 || all[0].Rank == 2)).Select(f => f.Address).ToArray();
  }
  static bool IsOurs(int port) {
    try { var ask = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/~sign"); ask.Proxy = null; ask.Timeout = 1500; using (var reply = new StreamReader(ask.GetResponse().GetResponseStream())) return reply.ReadToEnd() == Server.Sign; } catch (Exception) { return false; }
  }

  /// <summary>Options for tests: "--plain" starts neither window nor browser, "--quiet" no browser, "--port 8180", "--room 127.0.0.2" instead of the addresses of the network.</summary>
  [STAThread]
  static int Main(string[] args) {
    Func<string, string> given = name => { int i = Array.IndexOf(args, name); return i >= 0 && i + 1 < args.Length ? args[i + 1] : null; };
    bool plain = args.Contains("--plain"), quiet = plain || args.Contains("--quiet"); int wanted = int.Parse(given("--port") ?? Port.ToString()), port = wanted;
    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);

    var files = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "files");
    if (!File.Exists(Path.Combine(files, "index.html"))) { if (!plain) Ask("ملفات الألعاب ليست بجانب هذا البرنامج.\n\nإذا فتحته من داخل ملف مضغوط، فاستخرج المجلد كله أولًا، ثم شغّل «ابدأ» من داخله."); return 1; }

    var server = new Server(files);
    for (; ; port++) {
      try { server.Open(IPAddress.Loopback, port); break; } catch (SocketException) { }
      if (IsOurs(port)) { if (!quiet) Browse(port); return 0; } // started twice: the first one goes on
      if (port == wanted + 9) { if (!plain) Ask("تعذّر تشغيل الألعاب، لأن المنافذ من " + wanted + " إلى " + port + " مشغولة. أعد تشغيل الحاسوب، ثم حاول من جديد."); return 2; }
    }
    var room = given("--room") == null ? null : given("--room").Split(',').Select(IPAddress.Parse).ToArray();
    if (plain) { if (room != null) foreach (var a in room) server.Open(a, port); Thread.Sleep(Timeout.Infinite); }
    if (!quiet) Browse(port);
    Application.Run(new Desk(server, port, wanted, room)); return 0;
  }
}
