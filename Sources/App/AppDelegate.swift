import AppKit
import SwiftUI

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, ObservableObject {
    private let preferences = Preferences()
    private let secureStore: SecureStore = KeychainStore()
    private let panelController = CorrectionPanelController()
    private let hotKey = GlobalHotKey()
    private let keyboard = KeyboardSimulator()

    private lazy var selectionReader: SelectionReading = SelectionReader(keyboard: keyboard)
    private lazy var textReplacer: TextReplacing = TextReplacer(keyboard: keyboard)

    private lazy var coordinator = CorrectionCoordinator(
        selectionReader: selectionReader,
        textReplacer: textReplacer,
        panelController: panelController,
        preferences: preferences,
        secureStore: secureStore,
        openSettings: { [weak self] in self?.openSettings() }
    )

    private var settingsWindow: NSWindow?

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSLog("[FluentKey] applicationDidFinishLaunching granted=\(AccessibilityPermission.isGranted)")
        NSApp.setActivationPolicy(.accessory)

        // Only prompt the system dialog when access has not yet been granted.
        if !AccessibilityPermission.isGranted {
            _ = AccessibilityPermission.prompt()
        }

        hotKey.onTrigger = { [weak self] in
            Task { @MainActor in self?.coordinator.trigger() }
        }
        hotKey.bind(preferences.hotkey)

        installMenuBarItem()
    }

    private var statusItem: NSStatusItem?

    private func installMenuBarItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let button = item.button {
            button.title = "FK"
            if let image = NSImage(systemSymbolName: "text.bubble", accessibilityDescription: "FluentKey") {
                button.image = image
                button.title = ""
            }
        }
        let menu = NSMenu()
        let correct = NSMenuItem(title: "Correct Selection", action: #selector(menuCorrect), keyEquivalent: "")
        correct.target = self
        menu.addItem(correct)
        menu.addItem(.separator())
        let settings = NSMenuItem(title: "Settings…", action: #selector(menuSettings), keyEquivalent: ",")
        settings.target = self
        menu.addItem(settings)
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Quit FluentKey", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        item.menu = menu
        statusItem = item
        NSLog("[FluentKey] statusItem installed, visible=\(item.isVisible)")
    }

    @objc private func menuCorrect() { coordinator.trigger() }
    @objc private func menuSettings() { openSettings() }

    func triggerFromMenu() {
        coordinator.trigger()
    }

    func openSettings() {
        if settingsWindow == nil {
            let viewModel = SettingsViewModel(secureStore: secureStore, preferences: preferences)
            let hosting = NSHostingController(rootView: SettingsView(viewModel: viewModel))
            let window = NSWindow(contentViewController: hosting)
            window.title = "FluentKey Settings"
            window.styleMask = [.titled, .closable]
            window.isReleasedWhenClosed = false
            settingsWindow = window
        }
        settingsWindow?.center()
        settingsWindow?.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
}
