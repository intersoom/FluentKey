import Foundation

protocol CorrectionService {
    func correct(_ text: String, mode: CorrectionMode, style: CorrectionStyle) async throws -> CorrectionResult

    func correctStream(
        _ text: String,
        mode: CorrectionMode,
        style: CorrectionStyle
    ) -> AsyncThrowingStream<CorrectionEvent, Error>
}
