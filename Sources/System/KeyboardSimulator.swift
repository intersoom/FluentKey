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
        // Use a private state so our synthetic flags aren't OR'd with the
        // physical modifiers the user may still be holding from the hotkey.
        let source = CGEventSource(stateID: .privateState)
        let down = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: true)
        let up   = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: false)
        down?.flags = .maskCommand
        up?.flags = .maskCommand
        down?.post(tap: .cgSessionEventTap)
        up?.post(tap: .cgSessionEventTap)
    }
}
