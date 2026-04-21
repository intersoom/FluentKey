import AppKit
import SwiftUI

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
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
    private var statusItem: NSStatusItem?

    func applicationDidFinishLaunching(_ notification: Notification) {
        _ = AccessibilityPermission.prompt()

        hotKey.onTrigger = { [weak self] in
            Task { @MainActor in self?.coordinator.trigger() }
        }
        hotKey.bind(preferences.hotkey)

        installMenuBarItem()
    }

    @objc func openSettings() {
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

    private func installMenuBarItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        item.button?.image = NSImage(systemSymbolName: "text.bubble", accessibilityDescription: "FluentKey")

        let menu = NSMenu()
        menu.addItem(NSMenuItem(title: "Correct Selection", action: #selector(triggerMenuItem), keyEquivalent: ""))
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Settings…", action: #selector(openSettings), keyEquivalent: ","))
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Quit FluentKey", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        for menuItem in menu.items { menuItem.target = self }
        item.menu = menu
        statusItem = item
    }

    @objc private func triggerMenuItem() {
        coordinator.trigger()
    }
}
