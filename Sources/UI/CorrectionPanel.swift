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
        VStack(alignment: .leading, spacing: 12) {
            switch viewModel.state {
            case .loading:
                HStack {
                    ProgressView().scaleEffect(0.7)
                    Text("Correcting…").font(.callout).foregroundStyle(.secondary)
                }
            case .ready(let result):
                readyView(result)
            case .failed(let message):
                failedView(message)
            }
        }
        .padding(16)
        .frame(width: 440)
        .background(.regularMaterial)
        .cornerRadius(12)
    }

    @ViewBuilder
    private func readyView(_ result: CorrectionResult) -> some View {
        Text("Original").font(.caption).foregroundStyle(.secondary)
        Text(result.original)
            .font(.body)
            .foregroundStyle(.secondary)
            .textSelection(.enabled)

        Text(result.mode == .translate ? "Translated" : "Corrected")
            .font(.caption)
            .foregroundStyle(.secondary)

        DiffTextView(tokens: DiffBuilder.tokens(original: result.original, corrected: result.corrected))
            .textSelection(.enabled)

        HStack {
            Button("Cancel") { viewModel.onCancel() }
                .keyboardShortcut(.cancelAction)
            Spacer()
            Button("Copy") { viewModel.onCopy(result) }
                .keyboardShortcut("c", modifiers: [.command])
            Button("Replace") { viewModel.onReplace(result) }
                .keyboardShortcut(.defaultAction)
                .buttonStyle(.borderedProminent)
        }
    }

    @ViewBuilder
    private func failedView(_ message: String) -> some View {
        Text("Failed").font(.caption).foregroundStyle(.secondary)
        Text(message).font(.body)
        HStack {
            Button("Cancel") { viewModel.onCancel() }
                .keyboardShortcut(.cancelAction)
            Spacer()
            Button("Retry") { viewModel.onRetry() }
                .keyboardShortcut(.defaultAction)
                .buttonStyle(.borderedProminent)
        }
    }
}

private struct DiffTextView: View {
    let tokens: [DiffToken]

    var body: some View {
        tokens.reduce(Text("")) { acc, token in
            switch token {
            case .equal(let s):    return acc + Text(s)
            case .inserted(let s): return acc + Text(s).foregroundColor(.green).bold()
            case .removed(let s):  return acc + Text(s).strikethrough().foregroundColor(.red)
            }
        }
        .font(.body)
    }
}
