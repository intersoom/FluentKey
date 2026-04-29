import Foundation

enum CorrectionMode: Equatable {
    case polish       // Awkward English -> fluent English
    case translate    // Korean -> fluent English
}

enum CorrectionStyle: String, Codable, CaseIterable, Equatable {
    case casual
    case formal
    case concise

    static let `default`: CorrectionStyle = .casual

    var menuTitle: String {
        switch self {
        case .casual:  return "Casual"
        case .formal:  return "Formal"
        case .concise: return "Concise"
        }
    }

    var shortcutDigit: Int {
        switch self {
        case .casual:  return 1
        case .formal:  return 2
        case .concise: return 3
        }
    }
}

struct CorrectionResult: Equatable {
    let original: String
    let corrected: String
    let mode: CorrectionMode
    let style: CorrectionStyle
}

enum CorrectionEvent: Equatable {
    case partial(String)
    case completed(CorrectionResult)
}

enum CorrectionError: Error, Equatable {
    case missingAPIKey
    case invalidAPIKey
    case rateLimited
    case network(String)
    case server(Int, String)
    case emptyResponse
    case cancelled
}
