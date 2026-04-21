import AppKit
import ApplicationServices

enum AccessibilityPermission {
    static var isGranted: Bool {
        return AXIsProcessTrusted()
    }

    /// Prompts the system dialog asking the user to grant accessibility access.
    /// Returns the current state (may still be false immediately after prompt).
    @discardableResult
    static func prompt() -> Bool {
        let options = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        return AXIsProcessTrustedWithOptions(options)
    }

    static func openSystemSettings() {
        let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")!
        NSWorkspace.shared.open(url)
    }
}
