import Foundation

protocol CorrectionService {
    func correct(_ text: String, mode: CorrectionMode) async throws -> CorrectionResult
}
