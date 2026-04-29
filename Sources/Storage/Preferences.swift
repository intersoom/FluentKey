import Foundation
import Carbon.HIToolbox

struct HotKeyModifiers: OptionSet, Codable, Equatable {
    let rawValue: UInt32
    static let command = HotKeyModifiers(rawValue: UInt32(cmdKey))
    static let option  = HotKeyModifiers(rawValue: UInt32(optionKey))
    static let control = HotKeyModifiers(rawValue: UInt32(controlKey))
    static let shift   = HotKeyModifiers(rawValue: UInt32(shiftKey))
}

struct HotKeyBinding: Codable, Equatable {
    let keyCode: UInt32
    let modifiers: HotKeyModifiers
}

final class Preferences {
    private enum Keys {
        static let hotkey = "hotkey"
        static let model = "model"
        static let lastStyle = "lastStyle"
    }

    static let defaultHotkey = HotKeyBinding(
        keyCode: UInt32(kVK_ANSI_C),
        modifiers: [.control, .option]
    )
    static let defaultModel = "gpt-4o-mini"

    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var hotkey: HotKeyBinding {
        get {
            guard
                let data = defaults.data(forKey: Keys.hotkey),
                let decoded = try? JSONDecoder().decode(HotKeyBinding.self, from: data)
            else { return Self.defaultHotkey }
            return decoded
        }
        set {
            let data = try? JSONEncoder().encode(newValue)
            defaults.set(data, forKey: Keys.hotkey)
        }
    }

    var model: String {
        get { defaults.string(forKey: Keys.model) ?? Self.defaultModel }
        set { defaults.set(newValue, forKey: Keys.model) }
    }

    var lastStyle: CorrectionStyle {
        get {
            guard
                let raw = defaults.string(forKey: Keys.lastStyle),
                let decoded = CorrectionStyle(rawValue: raw)
            else { return .default }
            return decoded
        }
        set { defaults.set(newValue.rawValue, forKey: Keys.lastStyle) }
    }
}
