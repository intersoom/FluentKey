import SwiftUI

@MainActor
final class SettingsViewModel: ObservableObject {
    @Published var apiKey: String = ""
    @Published var model: String
    @Published var testMessage: String?
    @Published var isTesting = false

    private let secureStore: SecureStore
    private let preferences: Preferences
    private let apiKeyKey = "openai_api_key"

    init(secureStore: SecureStore, preferences: Preferences) {
        self.secureStore = secureStore
        self.preferences = preferences
        self.model = preferences.model
        self.apiKey = (try? secureStore.string(for: apiKeyKey)) ?? ""
    }

    func save() {
        do {
            if apiKey.isEmpty {
                try secureStore.remove(apiKeyKey)
            } else {
                try secureStore.setString(apiKey, for: apiKeyKey)
            }
            preferences.model = model
            testMessage = "Saved."
        } catch {
            testMessage = "Save failed: \(error.localizedDescription)"
        }
    }

    func test() async {
        isTesting = true
        defer { isTesting = false }
        let service = OpenAICorrectionService(apiKey: apiKey, model: model)
        do {
            _ = try await service.correct("hello", mode: .polish, style: .default)
            testMessage = "API key works."
        } catch CorrectionError.invalidAPIKey {
            testMessage = "Invalid API key."
        } catch {
            testMessage = "Test failed: \(error)"
        }
    }
}

struct SettingsView: View {
    @StateObject var viewModel: SettingsViewModel

    var body: some View {
        Form {
            Section("OpenAI") {
                SecureField("API Key", text: $viewModel.apiKey)
                Picker("Model", selection: $viewModel.model) {
                    Text("gpt-4o-mini").tag("gpt-4o-mini")
                    Text("gpt-4o").tag("gpt-4o")
                }
            }

            Section("Hotkey") {
                Text("⌃⌥C  (rebinding in a later version)")
                    .foregroundStyle(.secondary)
            }

            HStack {
                Button("Test") {
                    Task { await viewModel.test() }
                }
                .disabled(viewModel.apiKey.isEmpty || viewModel.isTesting)
                Button("Save") { viewModel.save() }
                    .keyboardShortcut(.defaultAction)
                if let message = viewModel.testMessage {
                    Text(message).foregroundStyle(.secondary).font(.callout)
                }
            }
        }
        .padding(20)
        .frame(width: 420)
    }
}
