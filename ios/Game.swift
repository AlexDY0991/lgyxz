import StoreKit
import UIKit
import WebKit

@main
final class Application: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: session.role)
        configuration.delegateClass = Scene.self
        return configuration
    }
}

final class Scene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = World()
        self.window = window
        window.makeKeyAndVisible()
    }

    func sceneDidEnterBackground(_ scene: UIScene) {
        (window?.rootViewController as? World)?.sleepAt = Date()
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        (window?.rootViewController as? World)?.resume()
    }

    func sceneWillResignActive(_ scene: UIScene) {
        (window?.rootViewController as? World)?.releaseInput()
    }
}

/// Plays the short beats the page asks for (src/impact.js). Unknown names are
/// ignored, and the system switch for haptics still applies.
final class Haptics: NSObject, WKScriptMessageHandler {
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let kind = message.body as? String else { return }
        switch kind {
        case "light": light.impactOccurred()
        case "medium": medium.impactOccurred()
        case "kill": medium.impactOccurred(intensity: 0.8)
        case "hurt", "heavy": heavy.impactOccurred()
        case "big":
            heavy.impactOccurred()
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.12) { [weak self] in self?.heavy.impactOccurred() }
        default: break
        }
    }
}

/// The monthly card (src/shop.js). The App Store sells it and signs what was
/// bought; the page passes that on to the game server, which checks the
/// signature (src/cards.js). A purchase is finished only once the server has it.
@MainActor
final class Shop: NSObject, WKScriptMessageHandlerWithReply {
    private static let card = "com.pipimj.longge.monthly"
    weak var page: WKWebView?
    private var updates: Task<Void, Never>?

    override init() {
        super.init()
        // Renewals, and purchases approved later, arrive by themselves.
        updates = Task { [weak self] in
            for await result in Transaction.updates where result.unsafePayloadValue.productID == Shop.card {
                guard let self else { return }
                _ = try? await self.page?.evaluateJavaScript("window.longgeCard?.('\(result.jwsRepresentation)') === 1")
            }
        }
    }

    deinit { updates?.cancel() }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any], let op = body["op"] as? String else {
            replyHandler(nil, "unknown")
            return
        }
        let text = body["value"] as? String ?? ""
        Task {
            do { replyHandler(try await self.answer(op, text), nil) }
            catch { replyHandler(["error": true], nil) }
        }
    }

    private func answer(_ op: String, _ value: String) async throws -> [String: Any] {
        switch op {
        case "price":
            guard let product = try await Product.products(for: [Shop.card]).first else { return ["error": true] }
            return ["price": product.displayPrice]
        case "buy":
            guard let tag = UUID(uuidString: value),
                  let product = try await Product.products(for: [Shop.card]).first else { return ["error": true] }
            switch try await product.purchase(options: [.appAccountToken(tag)]) {
            case .success(let result): return ["list": [result.jwsRepresentation]]
            case .pending: return ["pending": true]
            case .userCancelled: return ["cancelled": true]
            @unknown default: return ["error": true]
            }
        case "restore":
            try await AppStore.sync()
            return ["list": await held()]
        case "held":
            return ["list": await held()]
        case "finish":
            for await result in Transaction.unfinished where String(result.unsafePayloadValue.id) == value {
                await result.unsafePayloadValue.finish()
            }
            return ["ok": true]
        case "open":
            let pages = ["manage": "https://apps.apple.com/account/subscriptions",
                         "terms": "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"]
            guard let address = pages[value], let url = URL(string: address) else { return ["error": true] }
            return ["ok": await UIApplication.shared.open(url)]
        default:
            return ["error": true]
        }
    }

    /// What this Apple Account holds now, and anything not yet handed over.
    private func held() async -> [String] {
        var list: [String] = []
        for await result in Transaction.currentEntitlements where result.unsafePayloadValue.productID == Shop.card {
            list.append(result.jwsRepresentation)
        }
        for await result in Transaction.unfinished where result.unsafePayloadValue.productID == Shop.card {
            if !list.contains(result.jwsRepresentation) { list.append(result.jwsRepresentation) }
        }
        return list
    }
}

final class World: UIViewController, WKNavigationDelegate {
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.left, .right, .bottom] }

    private enum Source { case server, bundledOnline, offline }
    private var game: WKWebView!
    private let shop = Shop()
    private var endpoint = URL(string: "https://game.pipimj.com/")!
    private var source = Source.server
    private var starting = false
    private var crashes = 0
    private var watchdog: Timer?
    private let status = UILabel()
    private let retry = UIButton(type: .system)
    private let progress = UIProgressView(progressViewStyle: .default)
    private let percentage = UILabel()
    private var progressObservation: NSKeyValueObservation?

    private func showProgress(_ value: Int) {
        let percent = max(0, min(100, value))
        percentage.text = "\(percent)%"
        progress.progress = Float(percent) / 100
    }
    var sleepAt: Date?

    override func viewDidLoad() {
        super.viewDidLoad()
        #if DEBUG && targetEnvironment(simulator)
        if ProcessInfo.processInfo.arguments.contains("-LocalWorld") {
            endpoint = URL(string: "http://127.0.0.1:43971/?qa")!
        }
        #endif
        view.backgroundColor = UIColor(red: 0.04, green: 0.05, blue: 0.07, alpha: 1)
        status.textColor = UIColor(red: 0.92, green: 0.82, blue: 0.65, alpha: 1)
        status.font = .preferredFont(forTextStyle: .headline)
        retry.setTitle(chinese ? "重新连接" : "Reconnect", for: .normal)
        retry.tintColor = status.textColor
        retry.addTarget(self, action: #selector(reconnect), for: .touchUpInside)
        progress.progressTintColor = UIColor(red: 0.94, green: 0.73, blue: 0.39, alpha: 1)
        progress.trackTintColor = UIColor(red: 0.22, green: 0.18, blue: 0.13, alpha: 1)
        percentage.textColor = status.textColor
        percentage.font = .monospacedDigitSystemFont(ofSize: 15, weight: .medium)
        let stack = UIStackView(arrangedSubviews: [status, progress, percentage, retry])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 14
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            stack.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            progress.widthAnchor.constraint(equalTo: view.safeAreaLayoutGuide.widthAnchor, multiplier: 0.42),
            progress.heightAnchor.constraint(equalToConstant: 5),
            retry.heightAnchor.constraint(equalToConstant: 46)
        ])
        boot(.server)
    }

    @objc private func reconnect() {
        crashes = 0
        boot(.server)
    }

    private func boot(_ next: Source) {
        watchdog?.invalidate()
        progressObservation = nil
        progress.isHidden = false
        percentage.isHidden = false
        showProgress(0)
        game?.navigationDelegate = nil
        game?.stopLoading()
        game?.removeFromSuperview()
        source = next
        starting = true
        retry.isHidden = true
        status.isHidden = false
        status.text = next == .server
            ? (chinese ? "正在连接云冠港…" : "Connecting to the harbor…")
            : (chinese ? "正在点亮港灯…" : "Lighting the harbor lamps…")

        // A fresh view isolates late callbacks from prior loads. The persistent
        // website data store and the realm origin stay the same across updates.
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.defaultWebpagePreferences.preferredContentMode = .mobile
        let flags = "window.LONGGE_MOBILE=true;window.LONGGE_OFFLINE=\(next == .offline);"
        config.userContentController.add(Haptics(), name: "haptic")
        config.userContentController.addScriptMessageHandler(shop, contentWorld: .page, name: "shop")
        config.userContentController.addUserScript(WKUserScript(source: flags, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        game = WKWebView(frame: view.bounds, configuration: config)
        shop.page = game
        game.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        game.navigationDelegate = self
        // WebKit estimates navigation. Reserve the last 10% for the game's
        // version check and first rendered frame.
        progressObservation = game.observe(\.estimatedProgress, options: [.new]) { [weak self] web, _ in
            guard let self, web === self.game, self.starting else { return }
            self.showProgress(Int(web.estimatedProgress * 90))
        }
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.scrollView.bounces = false
        game.allowsLinkPreview = false
        game.alpha = 0
        #if DEBUG
        game.isInspectable = true
        #endif
        view.addSubview(game)
        watchdog = Timer.scheduledTimer(withTimeInterval: next == .server ? 14 : 10, repeats: false) { [weak self] _ in
            self?.failed()
        }
        if next == .server {
            game.load(URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 9))
            return
        }
        guard let file = Bundle.main.url(forResource: "World", withExtension: "html"),
              let data = try? Data(contentsOf: file, options: .mappedIfSafe),
              let response = HTTPURLResponse(url: endpoint, statusCode: 200, httpVersion: nil,
                    headerFields: ["Content-Type": "text/html; charset=utf-8"]) else {
            showRetry()
            return
        }
        game.loadSimulatedRequest(URLRequest(url: endpoint), response: response, responseData: data)
    }

    private func showRetry() {
        watchdog?.invalidate()
        starting = false
        game?.stopLoading()
        game?.alpha = 0
        status.isHidden = false
        status.text = chinese ? "游戏启动失败" : "Unable to start the game"
        progressObservation = nil
        progress.isHidden = true
        percentage.isHidden = true
        retry.isHidden = false
    }

    private func failed() {
        guard starting else { return }
        if source == .server { boot(.offline) } else { showRetry() }
    }

    private func sameOrigin(_ url: URL?) -> Bool {
        url?.scheme == endpoint.scheme && url?.host == endpoint.host && url?.port == endpoint.port
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard webView === game, action.targetFrame?.isMainFrame == true,
              let url = action.request.url, sameOrigin(url), url.path == "/" else {
            decisionHandler(.cancel)
            return
        }
        if url.query == "longge-retry" && !starting {
            decisionHandler(.cancel)
            reconnect()
            return
        }
        decisionHandler(url.query == endpoint.query ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        let response = navigationResponse.response as? HTTPURLResponse
        let valid = webView === game && sameOrigin(response?.url) && response?.statusCode == 200 &&
            response?.mimeType == "text/html" && navigationResponse.canShowMIMEType
        decisionHandler(valid ? .allow : .cancel)
        if !valid && webView === game { failed() }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if webView === game { failed() }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if webView === game { failed() }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        checkFirstFrame(webView)
    }

    private var chinese: Bool {
        Bundle.main.preferredLocalizations.first?.hasPrefix("zh") == true
    }

    private func checkFirstFrame(_ webView: WKWebView) {
        guard starting, game === webView else { return }
        // A 200 page can still be a proxy error, an old host, or a partially
        // deployed build. Only reveal the web view after a real game frame.
        let check = """
        (() => {
          const loading = document.getElementById('loading')
          if (!loading || !document.querySelector('#game canvas#ui')) return 'invalid'
          const version = document.querySelector('meta[name="longge-build"]')?.content
          if (\(source == .server)) {
            if (!version) return document.querySelector('script[src="/game.js"]') ? 'legacy' : 'invalid'
            if (version !== window.CHIME_BUILD) return 'invalid'
          }
          if (loading.hidden && window.LONGGE_READY) return 'ready'
          if (loading.dataset.boot) return loading.dataset.boot === 'error' ? 'invalid' : 'wait'
          // Earlier web builds used a translated label instead of a state.
          return /失败|未能|sync failed|could not be opened/i.test(document.getElementById('loadline')?.innerText || '') ? 'invalid' : 'wait'
        })()
        """
        webView.evaluateJavaScript(check) { [weak self, weak webView] value, _ in
            guard let self, let webView, self.game === webView, self.starting else { return }
            switch value as? String {
            case "ready":
                self.starting = false
                self.watchdog?.invalidate()
                self.progressObservation = nil
                self.showProgress(100)
                self.progress.isHidden = true
                self.percentage.isHidden = true
                self.status.isHidden = true
                webView.alpha = 1
            case "legacy":
                self.boot(.bundledOnline)
            case "wait":
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { [weak self, weak webView] in
                    if let webView { self?.checkFirstFrame(webView) }
                }
            default: self.failed()
            }
        }
    }

    func resume() {
        defer { sleepAt = nil }
        guard let sleepAt, Date().timeIntervalSince(sleepAt) >= 30, !starting, retry.isHidden else { return }
        game.evaluateJavaScript("window.longgeAtTitle?.() === true") { [weak self, weak game] result, _ in
            guard let self, game === self.game, result as? Bool == true else { return }
            self.reconnect()
        }
    }

    func releaseInput() {
        game?.evaluateJavaScript("window.dispatchEvent(new Event('blur'))")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        guard webView === game else { return }
        crashes += 1
        if crashes > 2 { showRetry() } else { boot(crashes == 1 ? source : .offline) }
    }
}
