import AppKit

enum ReplaceOutcome {
    case replaced
    case leftOnClipboard  // paste did not take effect; text is in pasteboard instead
}

protocol TextReplacing {
    func replace(with text: String) async -> ReplaceOutcome
}

final class TextReplacer: TextReplacing {
    private let keyboard: KeyboardSimulating
    private let pasteboard: NSPasteboard
    private let settleDelay: TimeInterval = 0.10

    init(keyboard: KeyboardSimulating, pasteboard: NSPasteboard = .general) {
        self.keyboard = keyboard
        self.pasteboard = pasteboard
    }

    func replace(with text: String) async -> ReplaceOutcome {
        let snapshot = PasteboardSnapshot.take(from: pasteboard)
        let startCount = pasteboard.changeCount

        pasteboard.clearContents()
        pasteboard.setString(text, forType: .string)

        await keyboard.simulateCommand(.paste)
        try? await Task.sleep(nanoseconds: UInt64(settleDelay * 1_000_000_000))

        // Heuristic: if changeCount hasn't advanced past our write, the paste never fired.
        // We can't truly verify the target app accepted the paste, so we treat successful
        // pasteboard write + no immediate error as "replaced" and only flag failure if
        // the clipboard write itself was clobbered before we could post the paste.
        let pasteboardIntact = pasteboard.changeCount > startCount
        if !pasteboardIntact {
            return .leftOnClipboard
        }

        snapshot.restore(to: pasteboard)
        return .replaced
    }
}
