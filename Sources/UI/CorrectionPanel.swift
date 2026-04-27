import SwiftUI

@MainActor
final class CorrectionPanelViewModel: ObservableObject {
    enum State {
        case loading
        case ready(CorrectionResult)
        case failed(String)
    }

    @Published var state: State = .loading

    let onReplace: (CorrectionResult) -> Void
    let onCopy: (CorrectionResult) -> Void
    let onCancel: () -> Void
    let onRetry: () -> Void

    init(
        onReplace: @escaping (CorrectionResult) -> Void,
        onCopy: @escaping (CorrectionResult) -> Void,
        onCancel: @escaping () -> Void,
        onRetry: @escaping () -> Void
    ) {
        self.onReplace = onReplace
        self.onCopy = onCopy
        self.onCancel = onCancel
        self.onRetry = onRetry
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
                    LinearGradient(
                        colors: [Color.white.opacity(0.10), .clear],
                        startPoint: .top,
                        endPoint: .center
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
            )
            .overlay(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .strokeBorder(Color.white.opacity(0.10), lineWidth: 0.5)
            )
            // compositingGroup() makes the shadow follow the rounded shape
            // instead of leaking from the bounding box.
            .compositingGroup()
            .shadow(color: .black.opacity(0.30), radius: 28, x: 0, y: 12)
            .padding(20)
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .loading:
            loadingView
        case .ready(let result):
            readyView(result)
        case .failed(let message):
            failedView(message)
        }
    }

    private var loadingView: some View {
        HStack(spacing: 10) {
            ProgressView()
                .controlSize(.small)
            Text("Polishing…")
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(.secondary)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 18)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func readyView(_ result: CorrectionResult) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            ModeBadge(mode: result.mode)

            DiffTextView(
                tokens: DiffBuilder.tokens(original: result.original, corrected: result.corrected),
                tint: result.mode.tint
            )
            .textSelection(.enabled)

            Text(result.original)
                .font(.system(size: 12))
                .foregroundStyle(.tertiary)
                .textSelection(.enabled)
                .padding(.top, 2)

            HStack(spacing: 8) {
                Spacer()
                Button("Cancel") { viewModel.onCancel() }
                    .keyboardShortcut(.cancelAction)
                Button("Copy") { viewModel.onCopy(result) }
                    .keyboardShortcut("c", modifiers: [.command])
                Button("Replace") { viewModel.onReplace(result) }
                    .keyboardShortcut(.defaultAction)
                    .buttonStyle(.borderedProminent)
            }
            .controlSize(.regular)
        }
        .padding(18)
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
            HStack(spacing: 8) {
                Spacer()
                Button("Cancel") { viewModel.onCancel() }
                    .keyboardShortcut(.cancelAction)
                Button("Retry") { viewModel.onRetry() }
                    .keyboardShortcut(.defaultAction)
                    .buttonStyle(.borderedProminent)
            }
        }
        .padding(18)
    }
}

private extension CorrectionMode {
    /// Color used by the mode badge and the inserted-token highlight.
    var tint: Color {
        switch self {
        case .polish:    return Color(red: 0.42, green: 0.55, blue: 0.92)  // cool lavender
        case .translate: return Color(red: 0.20, green: 0.66, blue: 0.62)  // teal
        }
    }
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

#Preview("Ready — Polish") {
    let vm = CorrectionPanelViewModel(
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .ready(CorrectionResult(
        original: "I want go home now because i am really tired",
        corrected: "I want to go home now because I'm really tired.",
        mode: .polish
    ))
    return CorrectionPanel(viewModel: vm).padding(40)
}

#Preview("Ready — Translate") {
    let vm = CorrectionPanelViewModel(
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .ready(CorrectionResult(
        original: "오늘 회의 너무 길었어요",
        corrected: "Today's meeting ran way too long.",
        mode: .translate
    ))
    return CorrectionPanel(viewModel: vm).padding(40)
}

#Preview("Loading") {
    let vm = CorrectionPanelViewModel(
        onReplace: { _ in }, onCopy: { _ in },
        onCancel: {}, onRetry: {}
    )
    vm.state = .loading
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
