import Foundation

enum DetectedLanguage {
    case english
    case korean
}

enum LanguageDetector {
    private static let koreanThreshold = 0.3

    static func detect(_ text: String) -> DetectedLanguage {
        let scalars = text.unicodeScalars.filter { !$0.properties.isWhitespace }
        guard !scalars.isEmpty else { return .english }

        let hangulCount = scalars.lazy.filter(isHangul).count
        let ratio = Double(hangulCount) / Double(scalars.count)
        return ratio > koreanThreshold ? .korean : .english
    }

    private static func isHangul(_ scalar: Unicode.Scalar) -> Bool {
        // Hangul Syllables block
        return (0xAC00...0xD7A3).contains(scalar.value)
    }
}
