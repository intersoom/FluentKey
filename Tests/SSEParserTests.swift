import XCTest
@testable import FluentKey

final class SSEParserTests: XCTestCase {

    func test_validDataLine_returnsDelta() {
        let line = #"data: {"id":"x","choices":[{"delta":{"content":"hello"}}]}"#
        XCTAssertEqual(SSEParser.parse(line: line), .delta("hello"))
    }

    func test_partialChunk_returnsDelta() {
        let line = #"data: {"choices":[{"delta":{"content":" world"}}]}"#
        XCTAssertEqual(SSEParser.parse(line: line), .delta(" world"))
    }

    func test_done_returnsDoneEvent() {
        XCTAssertEqual(SSEParser.parse(line: "data: [DONE]"), .done)
    }

    func test_emptyLine_returnsNil() {
        XCTAssertNil(SSEParser.parse(line: ""))
        XCTAssertNil(SSEParser.parse(line: "   "))
    }

    func test_nonDataLine_returnsNil() {
        XCTAssertNil(SSEParser.parse(line: ": comment"))
        XCTAssertNil(SSEParser.parse(line: "event: ping"))
    }

    func test_dataLineWithoutDeltaContent_returnsNil() {
        // Role-only delta (first chunk from OpenAI).
        let line = #"data: {"choices":[{"delta":{"role":"assistant"}}]}"#
        XCTAssertNil(SSEParser.parse(line: line))
    }

    func test_dataLineWithEmptyContent_returnsNil() {
        let line = #"data: {"choices":[{"delta":{"content":""}}]}"#
        XCTAssertNil(SSEParser.parse(line: line))
    }

    func test_malformedJSON_returnsNil() {
        XCTAssertNil(SSEParser.parse(line: "data: {not json"))
    }

    // === Sequence reconstruction ===

    func test_sequenceOfChunks_accumulatesIntoFullMessage() {
        let lines = [
            #"data: {"choices":[{"delta":{"role":"assistant"}}]}"#,
            #"data: {"choices":[{"delta":{"content":"I want"}}]}"#,
            #"data: {"choices":[{"delta":{"content":" to go"}}]}"#,
            #"data: {"choices":[{"delta":{"content":" home"}}]}"#,
            "data: [DONE]"
        ]

        var accumulated = ""
        var sawDone = false
        for line in lines {
            guard let event = SSEParser.parse(line: line) else { continue }
            switch event {
            case .delta(let chunk): accumulated.append(chunk)
            case .done: sawDone = true
            }
        }

        XCTAssertEqual(accumulated, "I want to go home")
        XCTAssertTrue(sawDone)
    }
}
