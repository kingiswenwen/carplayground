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
  // Keep recovery controls outside WebKit. A failed process cannot paint
  // its own reload screen, and may not accept another load on the old view.
  @MainActor
  final class Coordinator: NSObject, WKNavigationDelegate {
    private let site = LocalSite()
    private let home = URL(string: LocalSite.origin + "/index.html#/explore")!
    private weak var surface: UIView?
    private weak var game: WKWebView?
    private var retry: DispatchWorkItem?
    private var lastFailure: Date?
    private var failures = 0
    private var generation = 0
    private var ready = false
    private var lastLocation: URL?
    private var routeObserver: NSKeyValueObservation?

    private func local(_ url: URL?) -> Bool {
      url?.host == LocalSite.host && url?.port == Int(LocalSite.port) && url?.scheme == "http"
    }

    func attach(_ root: UIView) {
      surface = root
      startServer()
    }

    private func startServer() {
      discard()
      loading()
      let current = generation
      site.start { [weak self] started in
        guard let self, current == self.generation, self.surface != nil else { return }
        self.ready = started
        if started { self.show(self.home) } else { self.offerRetry() }
      }
    }

    private func discard() {
      generation += 1
      retry?.cancel()
      retry = nil
      routeObserver?.invalidate()
      routeObserver = nil
      game?.navigationDelegate = nil
      game?.stopLoading()
      game = nil
      surface?.subviews.forEach { $0.removeFromSuperview() }
    }

    private func loading() {
      guard let surface else { return }
      let backdrop = UIImageView(image: UIImage(named: "LaunchTown"))
      backdrop.frame = surface.bounds
      backdrop.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      backdrop.contentMode = .scaleAspectFill
      backdrop.clipsToBounds = true
      surface.addSubview(backdrop)
      let spinner = UIActivityIndicatorView(style: .large)
      spinner.color = .white
      spinner.center = CGPoint(x: surface.bounds.midX, y: surface.bounds.midY)
      spinner.autoresizingMask = [
        .flexibleTopMargin, .flexibleBottomMargin, .flexibleLeftMargin, .flexibleRightMargin,
      ]
      surface.addSubview(spinner)
      spinner.startAnimating()
    }

    private func offerRetry() {
      guard let surface else { return }
      discard()
      var style = UIButton.Configuration.filled()
      style.title = "重新打开汽车小镇"
      style.image = UIImage(systemName: "arrow.clockwise")
      style.imagePadding = 10
      style.cornerStyle = .capsule
      style.contentInsets = NSDirectionalEdgeInsets(top: 15, leading: 24, bottom: 15, trailing: 24)
      style.baseBackgroundColor = UIColor(red: 1, green: 0.84, blue: 0.41, alpha: 1)
      style.baseForegroundColor = UIColor(red: 0.09, green: 0.19, blue: 0.27, alpha: 1)
      let button = UIButton(
        configuration: style,
        primaryAction: UIAction { [weak self] _ in
          guard let self else { return }
          self.lastFailure = nil
          self.failures = 0
          if self.ready {
            self.show(self.home)
          } else {
            self.site.stop()
            self.startServer()
          }
        })
      button.sizeToFit()
      button.center = CGPoint(x: surface.bounds.midX, y: surface.bounds.midY)
      button.autoresizingMask = [
        .flexibleTopMargin, .flexibleBottomMargin, .flexibleLeftMargin, .flexibleRightMargin,
      ]
      surface.addSubview(button)
    }

    private func show(_ url: URL) {
      guard let surface, ready else { return }
      discard()
      loading()
      let config = WKWebViewConfiguration()
      config.allowsInlineMediaPlayback = true
      // Keep page scale fixed in the app while canvas gestures control the camera.
      config.ignoresViewportScaleLimits = false
      config.userContentController.addUserScript(WKUserScript(source: """
        const viewport = document.querySelector('meta[name="viewport"]');
        if (viewport) viewport.content += ', minimum-scale=1, maximum-scale=1, user-scalable=no';
        """, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
      let view = WKWebView(frame: surface.bounds, configuration: config)
      view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      view.isOpaque = false
      view.backgroundColor = .clear
      view.navigationDelegate = self
      view.scrollView.bounces = false
      view.scrollView.bouncesZoom = false
      view.scrollView.contentInsetAdjustmentBehavior = .never
      view.allowsBackForwardNavigationGestures = false
      game = view
      lastLocation = url
      routeObserver = view.observe(\.url, options: [.new]) { [weak self, weak view] _, change in
        guard let location = change.newValue ?? nil else { return }
        DispatchQueue.main.async {
          guard let self, view === self.game, self.local(location), location.path == "/index.html"
          else { return }
          self.lastLocation = location
        }
      }
      surface.addSubview(view)
      view.load(URLRequest(url: url))

      let current = generation
      let deadline = DispatchWorkItem { [weak self] in
        guard let self, self.generation == current else { return }
        // A replacement process that cannot start does not always deliver
        // didFail. Route a stalled load through the same bounded recovery.
        self.recover()
      }
      retry = deadline
      DispatchQueue.main.asyncAfter(deadline: .now() + 16, execute: deadline)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
      guard webView === game else { return }
      webView.scrollView.pinchGestureRecognizer?.isEnabled = false
      retry?.cancel()
      retry = nil
      surface?.subviews.filter { $0 is UIActivityIndicatorView || $0 is UIImageView }.forEach {
        $0.removeFromSuperview()
      }
    }

    func webView(
      _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
      withError error: Error
    ) {
      if game === webView, (error as NSError).code != NSURLErrorCancelled { recover() }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
      if game === webView, (error as NSError).code != NSURLErrorCancelled { recover() }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
      guard webView === game else { return }
      recover()
    }
    private func recover() {
      #if targetEnvironment(simulator)
      // Recreating WKWebView can crash dyld_sim again before our page even loads.
      // Cancel the watchdog and require an explicit retry on a simulator.
      offerRetry()
      #else
      let now = Date()
      failures = lastFailure.map { now.timeIntervalSince($0) < 60 ? failures + 1 : 0 } ?? 0
      lastFailure = now
      // Preserve the interrupted room for both a process failure and a
      // failed relaunch. The final automatic attempt opens the quiet title.
      let next = failures < 2 ? lastLocation ?? home : home
      guard failures < 3 else {
        offerRetry()
        return
      }
      discard()
      loading()
      let current = generation
      let recover = DispatchWorkItem { [weak self] in
        guard let self, self.generation == current else { return }
        self.show(next)
      }
      retry = recover
      DispatchQueue.main.asyncAfter(
        deadline: .now() + [2.0, 4.0, 6.0][failures], execute: recover)
      #endif
    }

    func webView(
      _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
      decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
      decisionHandler(local(action.request.url) ? .allow : .cancel)
    }

    func stop() {
      discard()
      surface = nil
      site.stop()
    }
  }

  func makeCoordinator() -> Coordinator { Coordinator() }

  func makeUIView(context: Context) -> UIView {
    let root = UIView()
    root.backgroundColor = UIColor(red: 0.065, green: 0.326, blue: 0.431, alpha: 1)
    #if targetEnvironment(simulator) && arch(arm64)
    // Direct Xcode launches bypass simulators.sh. Check before opening WebKit.
    if ProcessInfo.processInfo.environment["SIMULATOR_RUNTIME_BUILD_VERSION"] == "23D8133" {
      let message = UILabel()
      message.numberOfLines = 0
      message.textAlignment = .center
      message.textColor = .white
      message.text = "此模拟器版本（23D8133）曾反复导致网页进程崩溃。\n请在 Xcode 切换到其他 iOS 模拟器版本。"
      message.translatesAutoresizingMaskIntoConstraints = false
      root.addSubview(message)
      NSLayoutConstraint.activate([
        message.centerYAnchor.constraint(equalTo: root.centerYAnchor),
        message.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 24),
        message.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -24),
      ])
      return root
    }
    #endif
    context.coordinator.attach(root)
    return root
  }

  func updateUIView(_ view: UIView, context: Context) {}

  static func dismantleUIView(_ view: UIView, coordinator: Coordinator) {
    coordinator.stop()
  }
}

@main
struct CarTown: App {
  var body: some Scene {
    WindowGroup {
      PlaygroundSurface()
        .ignoresSafeArea(.container, edges: [.top, .bottom])
        .statusBarHidden(true)
        .persistentSystemOverlays(.hidden)
        .background(Color(red: 0.065, green: 0.326, blue: 0.431))
    }
  }
}
