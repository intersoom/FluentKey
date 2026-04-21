import Foundation

enum CorrectionMode: Equatable {
    case polish       // Awkward English -> fluent English
    case translate    // Korean -> fluent English
}

struct CorrectionResult: Equatable {
    let original: String
    let corrected: String
    let mode: CorrectionMode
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
