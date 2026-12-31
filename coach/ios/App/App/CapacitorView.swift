import SwiftUI
import Capacitor

/// Swiping in from either edge goes one step back. The page decides what that means: close a layer, or the screen before.
class HeelakViewController: CAPBridgeViewController, UIGestureRecognizerDelegate {
    override func capacitorDidLoad() {
        for edge in [UIRectEdge.left, .right] {
            let swipe = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(swiped))
            swipe.edges = edge
            swipe.delegate = self
            webView?.addGestureRecognizer(swipe)
        }
    }

    @objc private func swiped(_ swipe: UIScreenEdgePanGestureRecognizer) {
        guard swipe.state == .ended, let view = swipe.view else { return }
        let inward: CGFloat = swipe.edges == .left ? 1 : -1
        let far = swipe.translation(in: view).x * inward > view.bounds.width / 4
        let fast = swipe.velocity(in: view).x * inward > 500
        if far || fast {
            webView?.evaluateJavaScript("dispatchEvent(new Event('swipeback'))")
        }
    }

    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
        true
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        HeelakViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
