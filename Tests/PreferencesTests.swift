import XCTest
@testable import FluentKey

final class PreferencesTests: XCTestCase {

    private var defaults: UserDefaults!
    private var prefs: Preferences!

    override func setUp() {
        super.setUp()
        let suite = "com.fluentkey.tests.\(UUID().uuidString)"
        defaults = UserDefaults(suiteName: suite)!
        prefs = Preferences(defaults: defaults)
    }

    override func tearDown() {
        defaults.removePersistentDomain(forName: defaults.dictionaryRepresentation().keys.first ?? "")
        prefs = nil
        defaults = nil
        super.tearDown()
    }

    func test_defaultHotkey_isControlOptionC() {
        // keyCode 8 == "c"; modifier mask == control + option
        let expected = HotKeyBinding(keyCode: 8, modifiers: [.control, .option])
        XCTAssertEqual(prefs.hotkey, expected)
    }

    func test_defaultModel_isGpt4oMini() {
        XCTAssertEqual(prefs.model, "gpt-4o-mini")
    }

    func test_setHotkey_persists() {
        let binding = HotKeyBinding(keyCode: 14, modifiers: [.command, .shift])
        prefs.hotkey = binding
        let reloaded = Preferences(defaults: defaults)
        XCTAssertEqual(reloaded.hotkey, binding)
    }

    func test_setModel_persists() {
        prefs.model = "gpt-4o"
        let reloaded = Preferences(defaults: defaults)
        XCTAssertEqual(reloaded.model, "gpt-4o")
    }
}
