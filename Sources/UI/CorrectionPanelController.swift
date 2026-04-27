import AppKit
import SwiftUI

@MainActor
final class CorrectionPanelController {
    private var panel: NSPanel?
    private var viewModel: CorrectionPanelViewModel?

    /// Show the panel anchored to `anchor` (selection rect in Cocoa coords) when
    /// available; otherwise falls back to positioning near the mouse cursor.
    func show(viewModel: CorrectionPanelViewModel, anchor: CGRect? = nil) {
        close()
        self.viewModel = viewModel

        let hosting = NSHostingController(rootView: CorrectionPanel(viewModel: viewModel))
        hosting.view.wantsLayer = true
        hosting.view.layer?.backgroundColor = NSColor.clear.cgColor
        hosting.view.layer?.isOpaque = false

        let panel = KeyablePanel(
            contentRect: .zero,
            styleMask: [.nonactivatingPanel, .borderless, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        panel.isFloatingPanel = true
        panel.level = .floating
        panel.hidesOnDeactivate = false
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.isMovableByWindowBackground = true
        panel.contentViewController = hosting
        panel.setContentSize(hosting.view.fittingSize)
        panel.setFrameOrigin(preferredOrigin(for: panel, anchor: anchor))
        panel.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.panel = panel
    }

    func close() {
        panel?.close()
        panel = nil
        viewModel = nil
    }

    private func preferredOrigin(for panel: NSPanel, anchor: CGRect?) -> NSPoint {
        let panelSize = panel.frame.size
        let gap: CGFloat = 8

        if let anchor = anchor, anchor.width > 0, anchor.height > 0 {
            return popoverOrigin(around: anchor, panelSize: panelSize, gap: gap)
        }
        return originNearMouse(panelSize: panelSize, gap: gap * 2)
    }

    /// Place the panel just above the selection, horizontally centered on it.
    /// Falls back to below the selection when there is not enough headroom.
    private func popoverOrigin(around anchor: CGRect, panelSize: NSSize, gap: CGFloat) -> NSPoint {
        let screen = screen(containing: CGPoint(x: anchor.midX, y: anchor.midY)) ?? NSScreen.main
        guard let visible = screen?.visibleFrame else {
            return NSPoint(x: anchor.midX - panelSize.width / 2, y: anchor.maxY + gap)
        }

        var x = anchor.midX - panelSize.width / 2
        // Prefer above the selection (natural reading direction).
        var y = anchor.maxY + gap
        let fitsAbove = y + panelSize.height <= visible.maxY - gap
        if !fitsAbove {
            y = anchor.minY - panelSize.height - gap
        }

        x = min(max(x, visible.minX + gap), visible.maxX - panelSize.width - gap)
        y = min(max(y, visible.minY + gap), visible.maxY - panelSize.height - gap)
        return NSPoint(x: x, y: y)
    }

    private func originNearMouse(panelSize: NSSize, gap: CGFloat) -> NSPoint {
        let mouse = NSEvent.mouseLocation
        let screen = screen(containing: mouse) ?? NSScreen.main
        guard let visible = screen?.visibleFrame else { return mouse }
        var origin = NSPoint(x: mouse.x + gap, y: mouse.y - panelSize.height - gap)
        origin.x = min(max(origin.x, visible.minX + gap), visible.maxX - panelSize.width - gap)
        origin.y = min(max(origin.y, visible.minY + gap), visible.maxY - panelSize.height - gap)
        return origin
    }

    private func screen(containing point: CGPoint) -> NSScreen? {
        NSScreen.screens.first { NSMouseInRect(point, $0.frame, false) }
    }
}

/// Borderless NSPanel that can still become key so its SwiftUI buttons receive
/// `keyboardShortcut(...)` events (Enter, Esc, ⌘C).
private final class KeyablePanel: NSPanel {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }
}
