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

    func correct(_ text: String, mode: CorrectionMode, style: CorrectionStyle) async throws -> CorrectionResult {
        guard !apiKey.isEmpty else { throw CorrectionError.missingAPIKey }

        let prompt = Self.prompt(for: mode, style: style, text: text)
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
        return CorrectionResult(original: text, corrected: cleaned, mode: mode, style: style)
    }

    func correctStream(
        _ text: String,
        mode: CorrectionMode,
        style: CorrectionStyle
    ) -> AsyncThrowingStream<CorrectionEvent, Error> {
        AsyncThrowingStream { continuation in
            let task = Task { [self] in
                do {
                    try await self.streamInto(continuation, text: text, mode: mode, style: style)
                } catch is CancellationError {
                    continuation.finish(throwing: CorrectionError.cancelled)
                } catch {
                    continuation.finish(throwing: error)
                }
            }
            continuation.onTermination = { _ in task.cancel() }
        }
    }

    private func streamInto(
        _ continuation: AsyncThrowingStream<CorrectionEvent, Error>.Continuation,
        text: String,
        mode: CorrectionMode,
        style: CorrectionStyle
    ) async throws {
        guard !apiKey.isEmpty else { throw CorrectionError.missingAPIKey }

        let prompt = Self.prompt(for: mode, style: style, text: text)
        let body: [String: Any] = [
            "model": model,
            "temperature": 0.3,
            "max_tokens": 1000,
            "stream": true,
            "messages": [["role": "user", "content": prompt]]
        ]

        var request = URLRequest(url: endpoint, timeoutInterval: timeoutSeconds)
        request.httpMethod = "POST"
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("text/event-stream", forHTTPHeaderField: "Accept")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (bytes, response): (URLSession.AsyncBytes, URLResponse)
        do {
            (bytes, response) = try await session.bytes(for: request)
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
            // Drain a small body for context (best-effort).
            var snippet = ""
            for try await line in bytes.lines {
                snippet.append(line)
                if snippet.count > 512 { break }
            }
            throw CorrectionError.server(http.statusCode, snippet)
        }

        var accumulated = ""
        for try await line in bytes.lines {
            try Task.checkCancellation()
            guard let event = SSEParser.parse(line: line) else { continue }
            switch event {
            case .delta(let chunk):
                accumulated.append(chunk)
                continuation.yield(.partial(accumulated))
            case .done:
                let cleaned = sanitize(accumulated)
                guard !cleaned.isEmpty else {
                    throw CorrectionError.emptyResponse
                }
                let result = CorrectionResult(original: text, corrected: cleaned, mode: mode, style: style)
                continuation.yield(.completed(result))
                continuation.finish()
                return
            }
        }

        // Stream ended without `[DONE]`. If we accumulated something, treat it as completion.
        let cleaned = sanitize(accumulated)
        guard !cleaned.isEmpty else { throw CorrectionError.emptyResponse }
        let result = CorrectionResult(original: text, corrected: cleaned, mode: mode, style: style)
        continuation.yield(.completed(result))
        continuation.finish()
    }

    private func sanitize(_ raw: String) -> String {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.hasPrefix("\"") && s.hasSuffix("\"") && s.count >= 2 {
            s = String(s.dropFirst().dropLast())
        }
        return s.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    // MARK: - Prompt assembly

    private static func prompt(for mode: CorrectionMode, style: CorrectionStyle, text: String) -> String {
        let base = basePrompt(for: mode)
        let styleClause = styleClause(for: style)
        let examples = fewShotExamples(for: mode, style: style)
        let footer = "Return ONLY the rewritten message. No explanations, no quotes."

        var sections: [String] = [base, styleClause]
        if !examples.isEmpty {
            sections.append(examples)
        }
        sections.append(footer)
        sections.append("Text: \(text)")
        return sections.joined(separator: "\n\n")
    }

    private static func basePrompt(for mode: CorrectionMode) -> String {
        switch mode {
        case .polish:
            return """
            You are editing a chat message (Slack, iMessage, Discord, email, doc). \
            Rewrite the text in fluent, natural English while preserving meaning. \
            Fix grammar, missing words, awkward phrasing, and wrong word choice.
            """
        case .translate:
            return """
            Translate the following Korean text into fluent, natural English while \
            preserving meaning and intent.
            """
        }
    }

    private static func styleClause(for style: CorrectionStyle) -> String {
        switch style {
        case .casual:
            return """
            Style: Casual chat tone (Slack/iMessage register).
            - Use contractions (i'm, you're, gonna, wanna).
            - If the original is lowercase, keep it lowercase. Don't capitalize \
              "i" or sentence starts unless the user already did.
            - If the original has no terminal period, don't add one.
            - Don't formalize. "could you take a look" stays casual, not \
              "Would you mind reviewing this?".
            - Keep length close to the original. Don't add ideas or pleasantries.
            """
        case .formal:
            return """
            Style: Formal register (suitable for email, PR descriptions, docs).
            - Use full sentences with proper capitalization and terminal punctuation.
            - Avoid contractions ("I am" not "I'm", "cannot" not "can't").
            - Polite, professional tone. No slang.
            - Keep meaning intact; do not add new content or unnecessary pleasantries.
            """
        case .concise:
            return """
            Style: Concise. Preserve meaning, cut filler and redundancy.
            - Target roughly 30% shorter when possible without losing intent.
            - Remove hedges ("I think maybe", "kind of", "just"), redundant clauses, \
              and obvious pleasantries.
            - Keep only what's needed to convey the point.
            - Match the original capitalization and punctuation conventions.
            """
        }
    }

    private static func fewShotExamples(for mode: CorrectionMode, style: CorrectionStyle) -> String {
        switch (mode, style) {
        case (.polish, .casual):
            return """
            Example:
            Input: i want go home now
            Output: i wanna go home now
            """
        case (.polish, .formal):
            return """
            Example:
            Input: hey can you take a look at the doc when you get a sec
            Output: Could you please review the document when you have a moment?
            """
        case (.polish, .concise):
            return """
            Example:
            Input: I just wanted to quickly check in and see if maybe you had a chance to look at the doc
            Output: Did you get a chance to look at the doc?
            """
        case (.translate, .casual):
            return """
            Example:
            Input: 집에 가고 싶어
            Output: i wanna go home
            """
        case (.translate, .formal):
            return """
            Example:
            Input: 문서 한번 봐줄 수 있어요?
            Output: Could you please take a look at the document?
            """
        case (.translate, .concise):
            return """
            Example:
            Input: 혹시 시간 날 때 문서 한번 봐줄 수 있을까?
            Output: Can you review the doc?
            """
        }
    }
}
