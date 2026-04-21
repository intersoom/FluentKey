import Carbon.HIToolbox
import CoreGraphics

protocol KeyboardSimulating {
    func simulateCommand(_ key: CommandKey) async
}

enum CommandKey {
    case copy   // cmd+c
    case paste  // cmd+v
}

final class KeyboardSimulator: KeyboardSimulating {
    func simulateCommand(_ key: CommandKey) async {
        let keyCode: CGKeyCode = {
            switch key {
            case .copy:  return CGKeyCode(kVK_ANSI_C)
            case .paste: return CGKeyCode(kVK_ANSI_V)
            }
        }()
        let source = CGEventSource(stateID: .combinedSessionState)
        let down = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: true)
        let up   = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: false)
        down?.flags = .maskCommand
        up?.flags = .maskCommand
        down?.post(tap: .cghidEventTap)
        up?.post(tap: .cghidEventTap)
    }
}
