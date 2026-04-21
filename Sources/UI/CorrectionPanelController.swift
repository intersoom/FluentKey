import AppKit
import SwiftUI

@MainActor
final class CorrectionPanelController {
    private var panel: NSPanel?
    private var viewModel: CorrectionPanelViewModel?

    func show(viewModel: CorrectionPanelViewModel) {
        close()
        self.viewModel = viewModel

        let hosting = NSHostingController(rootView: CorrectionPanel(viewModel: viewModel))
        let panel = NSPanel(
            contentRect: .zero,
            styleMask: [.nonactivatingPanel, .titled, .closable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        panel.titleVisibility = .hidden
        panel.titlebarAppearsTransparent = true
        panel.isFloatingPanel = true
        panel.level = .floating
        panel.hidesOnDeactivate = false
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.contentViewController = hosting
        panel.setContentSize(hosting.view.fittingSize)
        panel.setFrameOrigin(preferredOrigin(for: panel))
        panel.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.panel = panel
    }

    func close() {
        panel?.close()
        panel = nil
        viewModel = nil
    }

    private func preferredOrigin(for panel: NSPanel) -> NSPoint {
        let mouse = NSEvent.mouseLocation
        let panelSize = panel.frame.size
        let screen = NSScreen.screens.first(where: { NSMouseInRect(mouse, $0.frame, false) }) ?? NSScreen.main
        guard let frame = screen?.visibleFrame else { return mouse }
        var origin = NSPoint(x: mouse.x + 16, y: mouse.y - panelSize.height - 16)
        origin.x = min(max(origin.x, frame.minX + 8), frame.maxX - panelSize.width - 8)
        origin.y = min(max(origin.y, frame.minY + 8), frame.maxY - panelSize.height - 8)
        return origin
    }
}
