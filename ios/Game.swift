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

    func sceneWillResignActive(_ scene: UIScene) {
        (window?.rootViewController as? World)?.releaseInput()
    }
}

final class World: UIViewController, WKNavigationDelegate {
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.left, .right, .bottom] }

    private var game: WKWebView!
    private var endpoint = URL(string: "https://game.pipimj.com/")!

    override func viewDidLoad() {
        super.viewDidLoad()
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.defaultWebpagePreferences.preferredContentMode = .mobile
        let scripts = config.userContentController
        scripts.addUserScript(WKUserScript(source: "window.LONGGE_MOBILE = true", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG && targetEnvironment(simulator)
        if ProcessInfo.processInfo.arguments.contains("-LocalWorld") {
            endpoint = URL(string: "http://127.0.0.1:43971/?qa")!
        }
        #endif
        game = WKWebView(frame: view.bounds, configuration: config)
        game.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        game.navigationDelegate = self
        game.isOpaque = false
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.scrollView.bounces = false
        game.allowsLinkPreview = false
        #if DEBUG
        game.isInspectable = true
        #endif
        view.backgroundColor = UIColor(red: 0.04, green: 0.05, blue: 0.07, alpha: 1)
        view.addSubview(game)
        boot()
    }

    private func boot() {
        guard let file = Bundle.main.url(forResource: "World", withExtension: "html"),
              let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            let label = UILabel(frame: view.bounds)
            label.textAlignment = .center
            label.text = "客户端资源缺失，请重新安装。"
            label.textColor = .white
            view.addSubview(label)
            return
        }
        // A local response with the realm's origin keeps /account, /chime and storage same-origin.
        let response = HTTPURLResponse(url: endpoint, statusCode: 200, httpVersion: "HTTP/1.1",
                                       headerFields: ["Content-Type": "text/html; charset=utf-8"])!
        game.loadSimulatedRequest(URLRequest(url: endpoint), response: response, responseData: data)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        let same = url?.host == endpoint.host && url?.scheme == endpoint.scheme && url?.port == endpoint.port
        decisionHandler(same && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }

    func releaseInput() {
        game?.evaluateJavaScript("window.dispatchEvent(new Event('blur'))")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { boot() }
}
