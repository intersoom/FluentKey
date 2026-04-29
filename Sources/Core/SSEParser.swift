import Foundation

// === OpenAI SSE delta parser ===
// Each SSE line from OpenAI Chat Completions streaming looks like:
//   data: {"id":"...","choices":[{"delta":{"content":"hi"}}]}
//   data: [DONE]
// Empty lines and lines that don't start with "data:" are ignored.

enum SSEParser {

    enum Event: Equatable {
        case delta(String)
        case done
    }

    /// Parses a single SSE line into an event. Returns nil if the line is empty,
    /// not a `data:` line, or has no `delta.content` payload.
    static func parse(line: String) -> Event? {
        let trimmed = line.trimmingCharacters(in: .whitespaces)
        guard trimmed.hasPrefix("data:") else { return nil }

        let payload = trimmed.dropFirst("data:".count).trimmingCharacters(in: .whitespaces)
        if payload == "[DONE]" {
            return .done
        }
        guard let data = payload.data(using: .utf8) else { return nil }
        guard
            let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
            let choices = json["choices"] as? [[String: Any]],
            let first = choices.first,
            let delta = first["delta"] as? [String: Any],
            let content = delta["content"] as? String,
            !content.isEmpty
        else {
            return nil
        }
        return .delta(content)
    }
}
