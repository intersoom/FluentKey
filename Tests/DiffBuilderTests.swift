import XCTest
@testable import FluentKey

final class DiffBuilderTests: XCTestCase {
    func test_identical_returnsAllEqual() {
        let tokens = DiffBuilder.tokens(original: "hello world", corrected: "hello world")
        XCTAssertEqual(tokens, [.equal("hello world")])
    }

    func test_insertion_marksInsertedTokens() {
        let tokens = DiffBuilder.tokens(original: "I want go home", corrected: "I want to go home")
        XCTAssertEqual(tokens, [
            .equal("I want "),
            .inserted("to "),
            .equal("go home")
        ])
    }

    func test_deletion_marksRemovedTokens() {
        let tokens = DiffBuilder.tokens(original: "I really want to go", corrected: "I want to go")
        XCTAssertEqual(tokens, [
            .equal("I "),
            .removed("really "),
            .equal("want to go")
        ])
    }

    func test_replacement_marksAsRemovedThenInserted() {
        let tokens = DiffBuilder.tokens(original: "I runned", corrected: "I ran")
        XCTAssertEqual(tokens, [
            .equal("I "),
            .removed("runned"),
            .inserted("ran")
        ])
    }

    func test_emptyOriginal_allInserted() {
        let tokens = DiffBuilder.tokens(original: "", corrected: "hello")
        XCTAssertEqual(tokens, [.inserted("hello")])
    }
}
