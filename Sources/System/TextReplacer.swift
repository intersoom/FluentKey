import AppKit

enum ReplaceOutcome {
    case replaced
    case leftOnClipboard  // paste did not take effect; text is in pasteboard instead
}

protocol TextReplacing {
    func replace(with text: String) async -> ReplaceOutcome
}

@MainActor
final class TextReplacer: TextReplacing {
    private let keyboard: KeyboardSimulating
    private let pasteboard: NSPasteboard
    private let focusReturnDelay: TimeInterval = 0.08
    private let settleDelay: TimeInterval = 0.10

    init(keyboard: KeyboardSimulating, pasteboard: NSPasteboard = .general) {
        self.keyboard = keyboard
        self.pasteboard = pasteboard
    }

    func replace(with text: String) async -> ReplaceOutcome {
        let snapshot = PasteboardSnapshot.take(from: pasteboard)
        let startCount = pasteboard.changeCount
        NSLog("[FluentKey] TextReplacer start, changeCount=\(startCount)")

        pasteboard.clearContents()
        pasteboard.setString(text, forType: .string)

        // Hand focus back to whichever app had it before our panel stole the
        // keyboard. Without this, the synthesized ⌘V goes to FluentKey itself
        // on the second and subsequent attempts.
        NSApp.hide(nil)
        try? await Task.sleep(nanoseconds: UInt64(focusReturnDelay * 1_000_000_000))

        await keyboard.simulateCommand(.paste)
        try? await Task.sleep(nanoseconds: UInt64(settleDelay * 1_000_000_000))

        let pasteboardIntact = pasteboard.changeCount > startCount
        NSLog("[FluentKey] TextReplacer post-paste changeCount=\(pasteboard.changeCount) intact=\(pasteboardIntact)")
        if !pasteboardIntact {
            return .leftOnClipboard
        }

        snapshot.restore(to: pasteboard)
        return .replaced
    }
}
