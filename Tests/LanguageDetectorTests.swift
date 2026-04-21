import XCTest
@testable import FluentKey

final class LanguageDetectorTests: XCTestCase {
    func test_pureEnglish_isEnglish() {
        XCTAssertEqual(LanguageDetector.detect("I want to go home"), .english)
    }

    func test_pureKorean_isKorean() {
        XCTAssertEqual(LanguageDetector.detect("집에 가고 싶어"), .korean)
    }

    func test_mostlyEnglishWithOneKoreanWord_isEnglish() {
        XCTAssertEqual(LanguageDetector.detect("Let's meet at 카페"), .english)
    }

    func test_mostlyKoreanWithEnglishWord_isKorean() {
        XCTAssertEqual(LanguageDetector.detect("오늘 meeting 있어"), .korean)
    }

    func test_emptyString_defaultsToEnglish() {
        XCTAssertEqual(LanguageDetector.detect(""), .english)
    }

    func test_whitespaceOnly_defaultsToEnglish() {
        XCTAssertEqual(LanguageDetector.detect("   \n "), .english)
    }

    func test_numbersAndPunctuation_defaultsToEnglish() {
        XCTAssertEqual(LanguageDetector.detect("123!?."), .english)
    }
}
