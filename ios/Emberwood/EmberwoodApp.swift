import UIKit
import WebKit

@main
final class EmberwoodApp: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: nil, sessionRole: session.role)
        config.delegateClass = GameScene.self
        return config
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameController()
        self.window = window
        window.makeKeyAndVisible()
    }

    func sceneWillResignActive(_ scene: UIScene) {
        (window?.rootViewController as? GameController)?.suspendGame()
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        (window?.rootViewController as? GameController)?.resumeGame()
    }
}

private final class GameController: UIViewController, WKNavigationDelegate {
    private let entry = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "public")
    private var game: WKWebView?
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.055, green: 0.047, blue: 0.071, alpha: 1)
        guard let entry else {
            let label = UILabel(frame: view.bounds)
            label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            label.textAlignment = .center
            label.textColor = .white
            label.text = "게임 파일을 찾을 수 없습니다. 앱을 다시 설치해 주세요."
            label.numberOfLines = 0
            view.addSubview(label)
            return
        }

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let bridge = GameBridge(entry: entry)
        for name in ["party", "copy", "texture"] {
            config.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: name)
        }

        let web = WKWebView(frame: view.bounds, configuration: config)
        web.navigationDelegate = self
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = .clear
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false
        web.isMultipleTouchEnabled = true
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        // viewport-fit=cover and CSS env(safe-area-inset-*) position the HUD.
        view.addSubview(web)
        game = web
        web.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
    }

    func suspendGame() {
        game?.evaluateJavaScript("""
            if (typeof persist === 'function') persist();
            window.dispatchEvent(new Event('blur'));
            if (typeof sounds !== 'undefined') sounds.pause(true);
            """, completionHandler: nil)
    }

    func resumeGame() {
        game?.evaluateJavaScript("""
            if (typeof sounds !== 'undefined') { sounds.pause(false); if (typeof mode !== 'undefined' && (mode !== 'heroes' || overturePlaying)) sounds.unlock(); }
            """, completionHandler: nil)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if let entry {
            webView.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.targetFrame?.isMainFrame == true,
              let entry, let url = action.request.url, url.isFileURL,
              url.standardizedFileURL.path == entry.standardizedFileURL.path else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }
}

// Never forward a party token to a redirected endpoint.
private final class NoRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

private final class GameBridge: NSObject, WKScriptMessageHandlerWithReply {
    private let entry: URL
    private let origin = "https://emberwood-whisper-kr.workspace-388863.chatgpt.site"
    private let network = URLSession(configuration: .ephemeral, delegate: NoRedirects(), delegateQueue: nil)

    init(entry: URL) {
        self.entry = entry
        super.init()
    }

    deinit { network.invalidateAndCancel() }

    @MainActor
    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame,
              let source = message.webView?.url, source.isFileURL,
              source.standardizedFileURL.path == entry.standardizedFileURL.path,
              let text = message.body as? String else {
            replyHandler(nil, "허용되지 않은 요청입니다.")
            return
        }

        // Opaque file origins may be rejected as texture sources by WebGL.
        // Supply only these bundled board textures through a same-document data URL.
        if message.name == "texture" {
            let allowed = ["glade", "ruins", "sand", "maple", "ice", "lava", "abyss"]
            guard allowed.contains(text),
                  let url = Bundle.main.url(forResource: text, withExtension: "webp", subdirectory: "public"),
                  let data = try? Data(contentsOf: url, options: .mappedIfSafe) else {
                replyHandler(nil, "배경을 찾을 수 없습니다.")
                return
            }
            replyHandler("data:image/webp;base64," + data.base64EncodedString(), nil)
            return
        }

        if message.name == "copy" {
            let prefix = origin + "/#party="
            let code = text.dropFirst(prefix.count)
            guard text.hasPrefix(prefix), code.utf8.count == 8,
                  code.utf8.allSatisfy({ (65...90).contains($0) || (48...57).contains($0) }) else {
                replyHandler(nil, "초대 링크가 올바르지 않습니다.")
                return
            }
            UIPasteboard.general.string = text
            replyHandler(true, nil)
            return
        }

        guard message.name == "party", text.utf8.count <= 24576,
              let endpoint = URL(string: origin + "/api/party"),
              let body = text.data(using: .utf8),
              let json = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
              json["op"] is String else {
            replyHandler(nil, "파티 요청을 확인해 주세요.")
            return
        }

        var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 8)
        request.httpMethod = "POST"
        request.httpBody = body
        request.httpShouldHandleCookies = false
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        Task { @MainActor in
            do {
                let (data, response) = try await network.data(for: request)
                guard let http = response as? HTTPURLResponse,
                      http.url == endpoint,
                      let body = String(data: data, encoding: .utf8) else {
                    replyHandler(nil, "파티 서버 응답이 올바르지 않습니다.")
                    return
                }
                replyHandler(["status": http.statusCode, "body": body] as [String: Any], nil)
            } catch {
                replyHandler(nil, "파티 서버에 연결할 수 없습니다.")
            }
        }
    }
}
