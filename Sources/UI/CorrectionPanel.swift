import AppKit
import SwiftUI

@MainActor
final class CorrectionPanelViewModel: ObservableObject {
    enum State: Equatable {
        case loading
        case streaming(partial: String)
        case ready(CorrectionResult)
        case restreaming(prevCorrected: String, partial: String)
        case failed(String)
    }

    @Published var state: State = .loading
    @Published var style: CorrectionStyle
    @Published var mode: CorrectionMode

    let onReplace: (CorrectionResult) -> Void
    let onCopy: (CorrectionResult) -> Void
    let onCancel: () -> Void
    let onRetry: () -> Void
    let onStyleChange: (CorrectionStyle) -> Void

    init(
        style: CorrectionStyle = .default,
        mode: CorrectionMode = .polish,
        onReplace: @escaping (CorrectionResult) -> Void,
        onCopy: @escaping (CorrectionResult) -> Void,
        onCancel: @escaping () -> Void,
        onRetry: @escaping () -> Void,
        onStyleChange: @escaping (CorrectionStyle) -> Void = { _ in }
    ) {
        self.style = style
        self.mode = mode
        self.onReplace = onReplace
        self.onCopy = onCopy
        self.onCancel = onCancel
        self.onRetry = onRetry
        self.onStyleChange = onStyleChange
    }

    var isBusy: Bool {
        switch state {
        case .loading, .streaming, .restreaming: return true
        case .ready, .failed: return false
        }
    }
}

struct CorrectionPanel: View {
    @ObservedObject var viewModel: CorrectionPanelViewModel

    var body: some View {
        content
            .frame(width: 460)
            .background(
                ZStack {
                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .fill(.ultraThinMaterial)
                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .fill(Color.white.opacity(0.20))
                    LinearGradient(
                        colors: [Color.white.opacity(0.12), .clear],
                        startPoint: .top,
                        endPoint: .center
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
            )
            .overlay(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .strokeBorder(Color.white.opacity(0.18), lineWidth: 0.5)
            )
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .loading:
            loadingView
        case .streaming(let partial):
            resultLayout(
                mainText: AnyView(StreamingText(text: partial, tint: viewModel.mode.tint)),
                original: nil,
                disabled: true,
                actionsResult: nil
            )
        case .ready(let result):
            resultLayout(
                mainText: AnyView(
                    DiffTextView(
                        tokens: DiffBuilder.tokens(original: result.original, corrected: result.corrected),
                        tint: result.mode.tint
                    )
                    .textSelection(.enabled)
                ),
                original: result.original,
                disabled: false,
                actionsResult: result
            )
        case .restreaming(let prev, let partial):
            resultLayout(
                mainText: AnyView(
                    ZStack(alignment: .topLeading) {
                        Text(prev)
                            .font(.system(size: 14))
                            .foregroundStyle(.primary.opacity(0.25))
                            .lineSpacing(3)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .fixedSize(horizontal: false, vertical: true)
                        StreamingText(text: partial, tint: viewModel.mode.tint)
                    }
                ),
                original: nil,
                disabled: true,
                actionsResult: nil
            )
        case .failed(let message):
            failedView(message)
        }
    }

    // Shared layout for streaming / ready / restreaming. Same skeleton so the
    // panel never reflows between states (caret position, button positions stay put).
    private func resultLayout(
        mainText: AnyView,
        original: String?,
        disabled: Bool,
        actionsResult: CorrectionResult?
    ) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .center, spacing: 10) {
                ModeBadge(mode: viewModel.mode)
                Spacer(minLength: 0)
                if viewModel.mode == .polish {
                    PresetToggle(
                        value: viewModel.style,
                        mode: viewModel.mode,
                        disabled: disabled,
                        onChange: { viewModel.onStyleChange($0) }
                    )
                }
            }

            mainText

            if let original = original {
                Text(original)
                    .font(.system(size: 12))
                    .foregroundStyle(.tertiary)
                    .textSelection(.enabled)
                    .padding(.top, 2)
            }

            HStack(spacing: 6) {
                Spacer()
                Button("Cancel") { viewModel.onCancel() }
                    .buttonStyle(GhostButtonStyle(disabled: disabled))
                    .keyboardShortcut(.cancelAction)
                    .disabled(disabled)

                Button("Copy") {
                    if let r = actionsResult { viewModel.onCopy(r) }
                }
                .buttonStyle(SecondaryButtonStyle(disabled: disabled || actionsResult == nil))
                .keyboardShortcut("c", modifiers: [.command])
                .disabled(disabled || actionsResult == nil)

                Button("Replace") {
                    if let r = actionsResult { viewModel.onReplace(r) }
                }
                .buttonStyle(PrimaryButtonStyle(tint: viewModel.mode.tint, disabled: disabled || actionsResult == nil))
                .keyboardShortcut(.defaultAction)
                .disabled(disabled || actionsResult == nil)
            }
        }
        .padding(18)
    }

    private var loadingView: some View {
        HStack(spacing: 10) {
            ProgressView().controlSize(.small)
            Text(viewModel.mode == .translate ? "Translating…" : "Polishing…")
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(.secondary)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 18)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func failedView(_ message: String) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 6) {
                Image(systemName: "exclamationmark.triangle.fill")
                    .foregroundStyle(.orange)
                Text("Something went wrong")
                    .font(.system(size: 13, weight: .semibold))
            }
            Text(message)
                .font(.system(size: 12))
                .foregroundStyle(.secondary)
            HStack(spacing: 6) {
                Spacer()
                Button("Cancel") { viewModel.onCancel() }
                    .buttonStyle(GhostButtonStyle())
                    .keyboardShortcut(.cancelAction)
                Button("Retry") { viewModel.onRetry() }
                    .buttonStyle(PrimaryButtonStyle(tint: .orange))
                    .keyboardShortcut(.defaultAction)
            }
        }
        .padding(18)
    }

}

// MARK: - Preset toggle

private struct PresetToggle: View {
    let value: CorrectionStyle
    let mode: CorrectionMode
    let disabled: Bool
    let onChange: (CorrectionStyle) -> Void

    var body: some View {
        HStack(spacing: 2) {
            ForEach(CorrectionStyle.allCases, id: \.self) { style in
                PresetPill(
                    style: style,
                    isActive: value == style,
                    tint: mode.tint,
                    disabled: disabled,
                    action: { onChange(style) }
                )
            }
        }
        .padding(2)
        .background(
            Capsule()
                .fill(Color.primary.opacity(0.04))
                .overlay(Capsule().strokeBorder(Color.primary.opacity(0.05), lineWidth: 0.5))
        )
        .opacity(disabled ? 0.5 : 1.0)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Style preset")
    }
}

private struct PresetPill: View {
    let style: CorrectionStyle
    let isActive: Bool
    let tint: Color
    let disabled: Bool
    let action: () -> Void

    @State private var isHovering = false
    @FocusState private var isFocused: Bool

    var body: some View {
        Button(action: action) {
            HStack(spacing: 4) {
                Text(style.displayName)
                    .font(.system(size: 11, weight: .medium))
                Text("⌘\(style.shortcutDigit)")
                    .font(.system(size: 9, weight: .medium, design: .monospaced))
                    .padding(.horizontal, 3)
                    .padding(.vertical, 1)
                    .background(
                        RoundedRectangle(cornerRadius: 3, style: .continuous)
                            .fill(isActive ? Color.white.opacity(0.25) : Color.primary.opacity(0.06))
                    )
                    .foregroundStyle(isActive ? Color.white.opacity(0.85) : .secondary)
                    .opacity(showsHint ? 1 : 0)
                    .accessibilityHidden(!showsHint)
            }
            .foregroundStyle(textColor)
            .padding(.horizontal, 9)
            .padding(.vertical, 3)
            .background(
                Capsule().fill(isActive ? tint : .clear)
            )
            .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .disabled(disabled)
        .focused($isFocused)
        .onHover { hovering in
            guard !disabled else { return }
            isHovering = hovering
            if hovering {
                NSCursor.pointingHand.push()
            } else {
                NSCursor.pop()
            }
        }
        .accessibilityAddTraits(isActive ? .isSelected : [])
        .accessibilityLabel(style.displayName)
        .accessibilityHint("Style preset, ⌘\(style.shortcutDigit)")
        .help(disabled ? "Wait for the current correction to finish." : "\(style.displayName) (⌘\(style.shortcutDigit))")
    }

    private var showsHint: Bool {
        !disabled && (isHovering || isFocused)
    }

    private var textColor: Color {
        if isActive { return .white }
        return isHovering ? .primary : .secondary
    }
}

// MARK: - Streaming text + caret

private struct StreamingText: View {
    let text: String
    let tint: Color

    var body: some View {
        // Single-color text (no diff during stream) + live caret to mark the edge.
        (Text(text.isEmpty ? " " : text).foregroundColor(.primary)
            + Text("▌").foregroundColor(tint))
            .font(.system(size: 14))
            .lineSpacing(3)
            .frame(maxWidth: .infinity, alignment: .leading)
            .fixedSize(horizontal: false, vertical: true)
            .modifier(CaretBlink())
    }
}

// Pulse the trailing caret at ~1 Hz. Honors prefers-reduced-motion.
private struct CaretBlink: ViewModifier {
    @State private var dimmed = false

    func body(content: Content) -> some View {
        content
            .opacity(reducedMotion ? 1.0 : (dimmed ? 0.55 : 1.0))
            .onAppear {
                guard !reducedMotion else { return }
                withAnimation(.easeInOut(duration: 0.5).repeatForever(autoreverses: true)) {
                    dimmed = true
                }
            }
    }

    private var reducedMotion: Bool {
        NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
    }
}

// MARK: - Button styles

private struct PrimaryButtonStyle: ButtonStyle {
    let tint: Color
    var disabled: Bool = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 12, weight: .semibold))
            .foregroundStyle(Color.white.opacity(disabled ? 0.8 : 1.0))
            .padding(.horizontal, 11)
            .padding(.vertical, 5)
            .background(
                RoundedRectangle(cornerRadius: 7, style: .continuous)
                    .fill(tint.opacity(disabled ? 0.6 : (configuration.isPressed ? 0.78 : 1.0)))
            )
            .contentShape(RoundedRectangle(cornerRadius: 7, style: .continuous))
    }
}

private struct SecondaryButtonStyle: ButtonStyle {
    var disabled: Bool = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(disabled ? Color.secondary.opacity(0.55) : Color.primary)
            .padding(.horizontal, 11)
            .padding(.vertical, 5)
            .background(
                RoundedRectangle(cornerRadius: 7, style: .continuous)
                    .fill(Color.primary.opacity(disabled ? 0.03 : (configuration.isPressed ? 0.10 : 0.06)))
            )
            .contentShape(RoundedRectangle(cornerRadius: 7, style: .continuous))
    }
}

private struct GhostButtonStyle: ButtonStyle {
    var disabled: Bool = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(Color.secondary.opacity(disabled ? 0.55 : 1.0))
            .padding(.horizontal, 9)
            .padding(.vertical, 5)
            .opacity(configuration.isPressed ? 0.5 : 1.0)
            .contentShape(RoundedRectangle(cornerRadius: 7, style: .continuous))
    }
}

// MARK: - Mode + style helpers

private extension CorrectionMode {
    var tint: Color {
        switch self {
        case .polish:    return Color(red: 0.42, green: 0.55, blue: 0.92)
        case .translate: return Color(red: 0.20, green: 0.66, blue: 0.62)
        }
    }
}

private extension CorrectionStyle {
    var displayName: String { menuTitle }
}

private struct ModeBadge: View {
    let mode: CorrectionMode

    var body: some View {
        let label: String = mode == .translate ? "TRANSLATE" : "POLISH"
        let icon: String = mode == .translate ? "globe" : "sparkles"
        HStack(spacing: 5) {
            Image(systemName: icon)
                .font(.system(size: 10, weight: .semibold))
            Text(label)
                .font(.system(size: 10, weight: .semibold))
                .tracking(0.8)
        }
        .foregroundStyle(mode.tint)
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(
            Capsule().fill(mode.tint.opacity(0.14))
        )
        .overlay(
            Capsule().strokeBorder(mode.tint.opacity(0.18), lineWidth: 0.5)
        )
    }
}

private struct DiffTextView: View {
    let tokens: [DiffToken]
    let tint: Color

    var body: some View {
        tokens.reduce(Text("")) { acc, token in
            switch token {
            case .equal(let s):
                return acc + Text(s).foregroundColor(.primary)
            case .inserted(let s):
                return acc + Text(s)
                    .foregroundColor(tint)
                    .fontWeight(.semibold)
            case .removed(let s):
                return acc + Text(s)
                    .strikethrough(true, color: .secondary.opacity(0.5))
                    .foregroundColor(.secondary.opacity(0.55))
            }
        }
        .font(.system(size: 14))
        .lineSpacing(3)
        .fixedSize(horizontal: false, vertical: true)
    }
}

// MARK: - Previews

#Preview("Loading") {
    let vm = CorrectionPanelViewModel(
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .loading
    return CorrectionPanel(viewModel: vm).padding(40)
}

#Preview("Streaming") {
    let vm = CorrectionPanelViewModel(
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .streaming(partial: "I wanna head home — I'm really")
    return CorrectionPanel(viewModel: vm).padding(40)
}

#Preview("Ready — Polish · Casual") {
    let vm = CorrectionPanelViewModel(
        style: .casual, mode: .polish,
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .ready(CorrectionResult(
        original: "I want go home now because i am really tired",
        corrected: "I wanna head home — I'm really tired.",
        mode: .polish, style: .casual
    ))
    return CorrectionPanel(viewModel: vm).padding(40)
}

#Preview("Ready — Translate (no preset row)") {
    let vm = CorrectionPanelViewModel(
        style: .casual, mode: .translate,
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .ready(CorrectionResult(
        original: "오늘 회의 너무 길었어요",
        corrected: "Today's meeting ran way too long.",
        mode: .translate, style: .casual
    ))
    return CorrectionPanel(viewModel: vm).padding(40)
}

#Preview("Re-streaming") {
    let vm = CorrectionPanelViewModel(
        style: .formal, mode: .polish,
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .restreaming(
        prevCorrected: "I wanna head home — I'm really tired.",
        partial: "I would like to go"
    )
    return CorrectionPanel(viewModel: vm).padding(40)
}

#Preview("Failed") {
    let vm = CorrectionPanelViewModel(
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .failed("Rate limited. Try again shortly.")
    return CorrectionPanel(viewModel: vm).padding(40)
}
