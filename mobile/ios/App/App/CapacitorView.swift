import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        LibreMedicineViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// LibreMedicine's web view (task 31.2). Kept in this file, which Xcode already builds,
/// so the project file doesn't need editing by hand.
class LibreMedicineViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        // Swipe in from the left edge to go back a page, like Safari.
        webView?.allowsBackForwardNavigationGestures = true
    }
}
