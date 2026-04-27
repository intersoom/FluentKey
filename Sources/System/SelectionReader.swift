import AppKit
import ApplicationServices

protocol SelectionReading {
    /// Returns the text currently selected in the frontmost app, plus the
    /// screen rect of that selection when the app exposes it via Accessibility.
    func readSelection() async throws -> SelectionInfo
}

enum SelectionError: Error, Equatable {
    case nothingSelected
}

final class SelectionReader: SelectionReading {
    private let keyboard: KeyboardSimulating
    private let pasteboard: NSPasteboard
    private let pollInterval: TimeInterval = 0.01
    private let maxWait: TimeInterval = 0.8
    /// Give the user time to release the hotkey modifiers before synthesizing ⌘C.
    private let preCopyDelay: TimeInterval = 0.08

    init(keyboard: KeyboardSimulating, pasteboard: NSPasteboard = .general) {
        self.keyboard = keyboard
        self.pasteboard = pasteboard
    }

    func readSelection() async throws -> SelectionInfo {
        // 1) Prefer Accessibility — it's synchronous, doesn't touch the clipboard,
        // doesn't race with modifier state, and includes selection bounds.
        if let info = readViaAccessibility() {
            NSLog("[FluentKey] SelectionReader AX len=\(info.text.count) rect=\(info.rect.map(\.debugDescription) ?? "nil")")
            return info
        }

        // 2) Fallback — simulate ⌘C against a backed-up pasteboard.
        let text = try await readViaPasteboard()
        return SelectionInfo(text: text, rect: nil)
    }

    // MARK: - Accessibility path

    private func readViaAccessibility() -> SelectionInfo? {
        let system = AXUIElementCreateSystemWide()
        var focusedRef: CFTypeRef?
        guard AXUIElementCopyAttributeValue(system, kAXFocusedUIElementAttribute as CFString, &focusedRef) == .success,
              let focused = focusedRef else { return nil }
        // swiftlint:disable:next force_cast
        let element = focused as! AXUIElement

        var textRef: CFTypeRef?
        guard AXUIElementCopyAttributeValue(element, kAXSelectedTextAttribute as CFString, &textRef) == .success,
              let text = textRef as? String, !text.isEmpty else { return nil }

        let rect = selectionRect(on: element)
        return SelectionInfo(text: text, rect: rect)
    }

    private func selectionRect(on element: AXUIElement) -> CGRect? {
        var rangeRef: CFTypeRef?
        guard AXUIElementCopyAttributeValue(element, kAXSelectedTextRangeAttribute as CFString, &rangeRef) == .success,
              let rangeValue = rangeRef else { return nil }

        var boundsRef: CFTypeRef?
        let status = AXUIElementCopyParameterizedAttributeValue(
            element,
            kAXBoundsForRangeParameterizedAttribute as CFString,
            rangeValue,
            &boundsRef
        )
        guard status == .success, let boundsValue = boundsRef else { return nil }

        var cgRect = CGRect.zero
        // AXValue -> CGRect
        guard AXValueGetValue(boundsValue as! AXValue, .cgRect, &cgRect) else { return nil }

        // AX rects use top-left origin; convert to Cocoa bottom-left origin.
        return flipToCocoa(cgRect)
    }

    private func flipToCocoa(_ rect: CGRect) -> CGRect {
        let screens = NSScreen.screens
        // Find the screen that contains the rect's origin (AX top-left).
        let screen = screens.first { screen in
            let frame = screen.frame
            let axOriginInCocoa = CGPoint(x: rect.origin.x, y: NSScreen.screens[0].frame.maxY - rect.origin.y)
            return frame.contains(axOriginInCocoa)
        } ?? NSScreen.main

        guard let topY = screen?.frame.maxY ?? screens.first?.frame.maxY else { return rect }
        return CGRect(
            x: rect.origin.x,
            y: topY - rect.origin.y - rect.size.height,
            width: rect.size.width,
            height: rect.size.height
        )
    }

    // MARK: - Pasteboard (fallback) path

    private func readViaPasteboard() async throws -> String {
        let snapshot = PasteboardSnapshot.take(from: pasteboard)
        let startCount = pasteboard.changeCount
        NSLog("[FluentKey] SelectionReader pb-fallback start, changeCount=\(startCount)")
        defer { snapshot.restore(to: pasteboard) }

        // Wait briefly for the user to release the hotkey modifiers.
        try? await Task.sleep(nanoseconds: UInt64(preCopyDelay * 1_000_000_000))
        await keyboard.simulateCommand(.copy)

        let deadline = Date().addingTimeInterval(maxWait)
        while Date() < deadline {
            if pasteboard.changeCount != startCount,
               let str = pasteboard.string(forType: .string),
               !str.isEmpty {
                NSLog("[FluentKey] SelectionReader pb-fallback got len=\(str.count)")
                return str
            }
            try? await Task.sleep(nanoseconds: UInt64(pollInterval * 1_000_000_000))
        }
        NSLog("[FluentKey] SelectionReader pb-fallback timeout")
        throw SelectionError.nothingSelected
    }
}

struct PasteboardSnapshot {
    let items: [[NSPasteboard.PasteboardType: Data]]

    static func take(from pasteboard: NSPasteboard) -> PasteboardSnapshot {
        let captured: [[NSPasteboard.PasteboardType: Data]] = (pasteboard.pasteboardItems ?? []).map { item in
            var dict: [NSPasteboard.PasteboardType: Data] = [:]
            for type in item.types {
                if let data = item.data(forType: type) {
                    dict[type] = data
                }
            }
            return dict
        }
        return PasteboardSnapshot(items: captured)
    }

    func restore(to pasteboard: NSPasteboard) {
        pasteboard.clearContents()
        let rehydrated: [NSPasteboardItem] = items.map { dict in
            let item = NSPasteboardItem()
            for (type, data) in dict {
                item.setData(data, forType: type)
            }
            return item
        }
        if !rehydrated.isEmpty {
            pasteboard.writeObjects(rehydrated)
        }
    }
}
