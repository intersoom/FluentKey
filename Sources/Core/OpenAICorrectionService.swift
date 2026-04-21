import Foundation

final class OpenAICorrectionService: CorrectionService {
    private let apiKey: String
    private let model: String
    private let session: URLSession
    private let endpoint = URL(string: "https://api.openai.com/v1/chat/completions")!
    private let timeoutSeconds: TimeInterval = 10

    init(apiKey: String, model: String, session: URLSession = .shared) {
        self.apiKey = apiKey
        self.model = model
        self.session = session
    }

    func correct(_ text: String, mode: CorrectionMode) async throws -> CorrectionResult {
        guard !apiKey.isEmpty else { throw CorrectionError.missingAPIKey }

        let prompt = Self.prompt(for: mode, text: text)
        let body: [String: Any] = [
            "model": model,
            "temperature": 0.3,
            "max_tokens": 1000,
            "messages": [["role": "user", "content": prompt]]
        ]

        var request = URLRequest(url: endpoint, timeoutInterval: timeoutSeconds)
        request.httpMethod = "POST"
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch {
            throw CorrectionError.network(error.localizedDescription)
        }

        guard let http = response as? HTTPURLResponse else {
            throw CorrectionError.network("non-http response")
        }

        switch http.statusCode {
        case 200...299:
            break
        case 401, 403:
            throw CorrectionError.invalidAPIKey
        case 429:
            throw CorrectionError.rateLimited
        default:
            let message = String(data: data, encoding: .utf8) ?? ""
            throw CorrectionError.server(http.statusCode, message)
        }

        guard
            let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
            let choices = json["choices"] as? [[String: Any]],
            let first = choices.first,
            let message = first["message"] as? [String: Any],
            let content = message["content"] as? String
        else {
            throw CorrectionError.emptyResponse
        }

        let cleaned = sanitize(content)
        guard !cleaned.isEmpty else { throw CorrectionError.emptyResponse }
        return CorrectionResult(original: text, corrected: cleaned, mode: mode)
    }

    private func sanitize(_ raw: String) -> String {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.hasPrefix("\"") && s.hasSuffix("\"") && s.count >= 2 {
            s = String(s.dropFirst().dropLast())
        }
        return s.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private static func prompt(for mode: CorrectionMode, text: String) -> String {
        switch mode {
        case .polish:
            return """
            You are an English writing assistant. Rewrite the given text in fluent, \
            natural, native-sounding English. Keep the original meaning and tone. \
            Preserve the register (casual stays casual, formal stays formal). \
            Return ONLY the corrected sentence. No explanations, no quotes.

            Text: \(text)
            """
        case .translate:
            return """
            Translate the following Korean text into fluent, natural English as a \
            native speaker would write it. Preserve the tone and register. \
            Return ONLY the English translation. No explanations, no quotes.

            Text: \(text)
            """
        }
    }
}
