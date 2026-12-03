import UIKit
import Capacitor

// Production AppDelegate: standard Capacitor 7 wiring plus a privacy cover
// that hides app content from the app switcher snapshot and while the app is
// inactive. The web layer separately wipes unlocked state when the app is
// backgrounded (native shell only), so returning shows the unlock gate.

@main
class AppDelegate: UIResponder, UIApplicationDelegate {

    // Scene lifecycle (iOS 27 SDK requires it): the window belongs to the
    // scene, so expose it here for the privacy cover and the test driver.
    var window: UIWindow? {
        get { UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.windows.first }.first }
        set { }
    }

    private let privacyCoverTag = 991122

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        NotificationCenter.default.addObserver(self, selector: #selector(handleShowLockOverlay), name: NSNotification.Name("DjOpsShowLockOverlay"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleHideLockOverlay), name: NSNotification.Name("DjOpsHideLockOverlay"), object: nil)
        return true
    }

    func addPrivacyCover() {
        guard let w = window, w.viewWithTag(privacyCoverTag) == nil else { return }
        let v = UIView(frame: w.bounds)
        v.tag = privacyCoverTag
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.backgroundColor = UIColor(red: 10.0/255.0, green: 22.0/255.0, blue: 40.0/255.0, alpha: 1)
        let l = UILabel()
        l.text = "DJ Ops"
        l.textColor = UIColor(white: 1, alpha: 0.55)
        l.font = .systemFont(ofSize: 17, weight: .semibold)
        l.translatesAutoresizingMaskIntoConstraints = false
        v.addSubview(l)
        NSLayoutConstraint.activate([
            l.centerXAnchor.constraint(equalTo: v.centerXAnchor),
            l.centerYAnchor.constraint(equalTo: v.centerYAnchor)
        ])
        w.addSubview(v)
    }

    func removePrivacyCover() {
        window?.viewWithTag(privacyCoverTag)?.removeFromSuperview()
    }

    // Lock overlay (105): a native, always-paints lock screen shown while the
    // web layer is locked. It stays visible even if the web view paints
    // nothing: version label, instruction, Unlock button, passphrase way out.
    private let lockOverlayTag = 991133

    @objc private func handleShowLockOverlay() { showLockOverlay() }
    @objc private func handleHideLockOverlay() { hideLockOverlay() }

    func showLockOverlay() {
        DispatchQueue.main.async { [self] in
            guard let w = window, w.viewWithTag(lockOverlayTag) == nil else { return }
            let v = UIView(frame: w.bounds)
            v.tag = lockOverlayTag
            v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            v.backgroundColor = UIColor(red: 10.0/255.0, green: 22.0/255.0, blue: 40.0/255.0, alpha: 1)
            let ver = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? ""
            let title = UILabel()
            title.text = ver.isEmpty ? "Dressjet Ops" : "Dressjet Ops 1.0 (\(ver))"
            title.textColor = .white
            title.font = .systemFont(ofSize: 24, weight: .bold)
            title.textAlignment = .center
            let sub = UILabel()
            sub.text = "Unlock this phone to continue."
            sub.textColor = UIColor(white: 1, alpha: 0.75)
            sub.font = .systemFont(ofSize: 16)
            sub.textAlignment = .center
            let btn = UIButton(type: .system)
            btn.setTitle("Unlock", for: .normal)
            btn.setTitleColor(.white, for: .normal)
            btn.titleLabel?.font = .systemFont(ofSize: 17, weight: .semibold)
            btn.backgroundColor = UIColor(red: 46.0/255.0, green: 102.0/255.0, blue: 190.0/255.0, alpha: 1)
            btn.layer.cornerRadius = 10
            btn.contentEdgeInsets = UIEdgeInsets(top: 12, left: 32, bottom: 12, right: 32)
            btn.addTarget(self, action: #selector(lockOverlayUnlockTapped), for: .touchUpInside)
            let alt = UIButton(type: .system)
            alt.setTitle("Use passphrase instead", for: .normal)
            alt.setTitleColor(UIColor(white: 1, alpha: 0.7), for: .normal)
            alt.titleLabel?.font = .systemFont(ofSize: 14)
            alt.addTarget(self, action: #selector(lockOverlayPassphraseTapped), for: .touchUpInside)
            [title, sub, btn, alt].forEach { x in
                x.translatesAutoresizingMaskIntoConstraints = false
                v.addSubview(x)
            }
            NSLayoutConstraint.activate([
                title.centerXAnchor.constraint(equalTo: v.centerXAnchor),
                title.centerYAnchor.constraint(equalTo: v.centerYAnchor, constant: -86),
                sub.topAnchor.constraint(equalTo: title.bottomAnchor, constant: 10),
                sub.centerXAnchor.constraint(equalTo: v.centerXAnchor),
                btn.topAnchor.constraint(equalTo: sub.bottomAnchor, constant: 28),
                btn.centerXAnchor.constraint(equalTo: v.centerXAnchor),
                alt.topAnchor.constraint(equalTo: btn.bottomAnchor, constant: 18),
                alt.centerXAnchor.constraint(equalTo: v.centerXAnchor)
            ])
            w.addSubview(v)
        }
    }

    func hideLockOverlay() {
        DispatchQueue.main.async { [self] in
            window?.viewWithTag(lockOverlayTag)?.removeFromSuperview()
        }
    }

    @objc private func lockOverlayUnlockTapped() {
        guard let vc = window?.rootViewController as? CAPBridgeViewController else { return }
        vc.webView?.evaluateJavaScript("var b=document.getElementById('dvu');if(b){b.click();}") { _, _ in }
    }

    @objc private func lockOverlayPassphraseTapped() {
        guard let vc = window?.rootViewController as? CAPBridgeViewController else { return }
        vc.webView?.evaluateJavaScript("var u=document.getElementById('upp');if(u){u.click();}") { _, _ in }
        hideLockOverlay()
    }

    func application(_ application: UIApplication, configurationForConnecting connectingSceneSession: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
        c.delegateClass = SceneDelegate.self
        return c
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    private var app: AppDelegate? { UIApplication.shared.delegate as? AppDelegate }

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        // The window and Capacitor bridge view controller come from the
        // storyboard named by UISceneStoryboardFile in Info.plist.
        for c in connectionOptions.urlContexts {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: c.url, options: [:])
        }
    }

    func sceneWillResignActive(_ scene: UIScene) { app?.addPrivacyCover() }
    func sceneDidEnterBackground(_ scene: UIScene) { app?.addPrivacyCover() }
    func sceneDidBecomeActive(_ scene: UIScene) { app?.removePrivacyCover() }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        for c in URLContexts {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: c.url, options: [:])
        }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }
}
