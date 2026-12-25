import Network
import SwiftUI
import UniformTypeIdentifiers
import WebKit

// Serve bundled files only on device loopback. This gives ES modules, WebGL
// textures, IndexedDB and SubtleCrypto one stable local origin without a CDN.
final class LocalSite {
  private let queue = DispatchQueue(label: "dev.cartown.play")
  static let port: UInt16 = 56243
  static let host = "127.0.0.1"
  static let origin = "http://\(host):\(port)"
  private var listener: NWListener?
  private let root = Bundle.main.bundleURL.appendingPathComponent("Site", isDirectory: true)

  func start(_ handler: @escaping (Bool) -> Void) {
    do {
      let options = NWParameters.tcp
      options.requiredLocalEndpoint = .hostPort(
        host: .ipv4(.loopback), port: NWEndpoint.Port(rawValue: Self.port)!)
      let socket = try NWListener(using: options)
      socket.newConnectionHandler = { [weak self] request in
        guard let self else {
          request.cancel()
          return
        }
        request.start(queue: self.queue)
        self.read(request, Data())
      }
      socket.stateUpdateHandler = { state in
        switch state {
        case .ready: DispatchQueue.main.async { handler(true) }
        case .failed: DispatchQueue.main.async { handler(false) }
        default: break
        }
      }
      listener = socket
      socket.start(queue: queue)
    } catch { handler(false) }
  }

  func stop() {
    listener?.cancel()
    listener = nil
  }

  private func read(_ conn: NWConnection, _ partial: Data) {
    conn.receive(minimumIncompleteLength: 1, maximumLength: 16384) {
      [weak self] data, _, ended, error in
      guard let self, let data, error == nil, partial.count + data.count < 32768 else {
        conn.cancel()
        return
      }
      let bytes = partial + data
      guard let text = String(data: bytes, encoding: .utf8), text.contains("\r\n\r\n") else {
        if ended { conn.cancel() } else { self.read(conn, bytes) }
        return
      }
      self.respond(conn, text.components(separatedBy: "\r\n"))
    }
  }
  private func respond(_ conn: NWConnection, _ lines: [String]) {
    func send(
      _ status: String, _ mime: String, _ data: Data, _ extra: String = "", head: Bool = false
    ) {
      let header =
        "HTTP/1.1 \(status)\r\nContent-Length: \(data.count)\r\nContent-Type: \(mime)\r\nAccept-Ranges: bytes\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\n\(extra)Connection: close\r\n\r\n"
      var bytes = Data(header.utf8)
      if !head { bytes.append(data) }
      conn.send(content: bytes, completion: .contentProcessed { _ in conn.cancel() })
    }
    let request = lines[0].split(separator: " ")
    let host = "host: \(Self.host):\(Self.port)"
    guard request.count == 3, request[0] == "GET" || request[0] == "HEAD",
      lines.contains(where: { $0.lowercased() == host }),
      let path = String(request[1]).split(separator: "?").first?.removingPercentEncoding,
      path == "/index.html" || path.hasPrefix("/assets/") || path.hasPrefix("/media/"),
      !path.contains(".."), !path.contains("\\"), !path.contains("%"), !path.contains("\0")
    else {
      send("404 Not Found", "text/plain", Data())
      return
    }
    let item = root.appendingPathComponent(String(path.dropFirst()))
    let types = [
      "js": "text/javascript", "css": "text/css", "html": "text/html", "mp3": "audio/mpeg",
      "woff": "font/woff", "glb": "model/gltf-binary", "json": "application/json",
      "webp": "image/webp",
      "svg": "image/svg+xml", "png": "image/png", "wasm": "application/wasm",
    ]
    guard let type = types[item.pathExtension],
      let data = try? Data(contentsOf: item, options: .mappedIfSafe)
    else {
      send("404 Not Found", "text/plain", Data())
      return
    }
    if let range = lines.first(where: { $0.lowercased().hasPrefix("range: bytes=") }) {
      let parts = range.dropFirst("range: bytes=".count).split(
        separator: "-", omittingEmptySubsequences: false)
      guard parts.count == 2, let low = Int(parts[0]), low >= 0, low < data.count else {
        send("416 Range Not Satisfiable", "text/plain", Data())
        return
      }
      let high = min(Int(parts[1]) ?? (data.count - 1), data.count - 1)
      guard high >= low else {
        send("416 Range Not Satisfiable", "text/plain", Data())
        return
      }
      send(
        "206 Partial Content", type, data.subdata(in: low..<(high + 1)),
        "Content-Range: bytes \(low)-\(high)/\(data.count)\r\n", head: request[0] == "HEAD")
    } else {
      send("200 OK", type, data, head: request[0] == "HEAD")
    }
  }
}

struct PlaygroundSurface: UIViewRepresentable {
  final class Coordinator: NSObject, WKNavigationDelegate {
    let site = LocalSite()
    private var lastRecovery: Date?
    private var recoveryCount = 0
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
      let now = Date()
      if let lastRecovery, now.timeIntervalSince(lastRecovery) < 60 {
        recoveryCount += 1
      } else {
        recoveryCount = 0
      }
      lastRecovery = now
      let home = URL(string: LocalSite.origin + "/index.html#/explore")!
      let url = webView.url.flatMap { u in
        u.host == LocalSite.host && u.port == Int(LocalSite.port) && u.scheme == "http" ? u : nil
      } ?? home
      // Recover the latest local route once. A second failure goes home and
      // further attempts require a tap, avoiding an unattended restart loop.
      guard recoveryCount < 2 else {
        let button = UIButton(type: .system)
        button.setTitle("重新打开汽车小镇", for: .normal)
        button.addAction(UIAction { [weak webView, weak button, weak self] _ in
          self?.recoveryCount = 0
          button?.removeFromSuperview()
          webView?.load(URLRequest(url: home))
        }, for: .touchUpInside)
        button.sizeToFit()
        button.center = CGPoint(x:webView.bounds.midX, y:webView.bounds.midY)
        webView.addSubview(button)
        return
      }
      let next = recoveryCount == 0 ? url : home
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak webView] in
        guard let webView, webView.window != nil else { return }
        webView.load(URLRequest(url: next))
      }
    }
    func webView(
      _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
      decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
      let url = action.request.url
      decisionHandler(
        url?.host == LocalSite.host && url?.port == Int(LocalSite.port) && url?.scheme == "http"
          ? .allow : .cancel)
    }
  }

  func makeCoordinator() -> Coordinator { Coordinator() }
  func makeUIView(context: Context) -> WKWebView {
    let config = WKWebViewConfiguration()
    config.allowsInlineMediaPlayback = true
    let game = WKWebView(frame: .zero, configuration: config)
    game.navigationDelegate = context.coordinator
    game.scrollView.bounces = false
    game.scrollView.contentInsetAdjustmentBehavior = .never
    game.allowsBackForwardNavigationGestures = false
    context.coordinator.site.start { [weak game] ready in
      guard ready else {
        let label = UILabel()
        label.text = "暂时无法打开本地小镇，关闭试玩版后再打开。"
        label.sizeToFit()
        label.center = game?.center ?? .zero
        game?.addSubview(label)
        return
      }
      let url = URL(string: LocalSite.origin + "/index.html#/explore")!
      game?.load(URLRequest(url: url))
    }
    return game
  }
  func updateUIView(_ view: WKWebView, context: Context) {}
  static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
    view.stopLoading()
    coordinator.site.stop()
  }
}

@main
struct PreviewTown: App {
  var body: some Scene {
    WindowGroup {
      PlaygroundSurface()
        .ignoresSafeArea(.container, edges: [.top, .bottom])
        .statusBarHidden(true)
        .persistentSystemOverlays(.hidden)
        .background(Color(red: 0.086, green: 0.306, blue: 0.272))
    }
  }
}
