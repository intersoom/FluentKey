import AppKit

protocol SelectionReading {
    /// Returns the text that was selected at the time of the call.
    /// - Throws: `SelectionError.nothingSelected` if no text could be read.
    func readSelection() async throws -> String
}

enum SelectionError: Error, Equatable {
    case nothingSelected
}

final class SelectionReader: SelectionReading {
    private let keyboard: KeyboardSimulating
    private let pasteboard: NSPasteboard
    private let pollInterval: TimeInterval = 0.01
    private let maxWait: TimeInterval = 0.3

    init(keyboard: KeyboardSimulating, pasteboard: NSPasteboard = .general) {
        self.keyboard = keyboard
        self.pasteboard = pasteboard
    }

    func readSelection() async throws -> String {
        let snapshot = PasteboardSnapshot.take(from: pasteboard)
        let startCount = pasteboard.changeCount
        NSLog("[FluentKey] SelectionReader start, changeCount=\(startCount)")
        defer { snapshot.restore(to: pasteboard) }

        await keyboard.simulateCommand(.copy)

        let deadline = Date().addingTimeInterval(maxWait)
        while Date() < deadline {
            if pasteboard.changeCount != startCount,
               let str = pasteboard.string(forType: .string),
               !str.isEmpty {
                NSLog("[FluentKey] SelectionReader got changeCount=\(pasteboard.changeCount) len=\(str.count)")
                return str
            }
            try? await Task.sleep(nanoseconds: UInt64(pollInterval * 1_000_000_000))
        }
        NSLog("[FluentKey] SelectionReader timeout, changeCount=\(pasteboard.changeCount)")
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
