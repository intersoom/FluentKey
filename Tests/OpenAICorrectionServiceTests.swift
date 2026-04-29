import XCTest
@testable import FluentKey

final class OpenAICorrectionServiceTests: XCTestCase {

    private var session: URLSession!

    override func setUp() {
        super.setUp()
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        session = URLSession(configuration: config)
        MockURLProtocol.handler = nil
    }

    override func tearDown() {
        MockURLProtocol.handler = nil
        session = nil
        super.tearDown()
    }

    func test_polish_sendsCorrectRequestAndParsesResponse() async throws {
        MockURLProtocol.handler = { request in
            XCTAssertEqual(request.url?.absoluteString, "https://api.openai.com/v1/chat/completions")
            XCTAssertEqual(request.httpMethod, "POST")
            XCTAssertEqual(request.value(forHTTPHeaderField: "Authorization"), "Bearer test-key")
            XCTAssertEqual(request.value(forHTTPHeaderField: "Content-Type"), "application/json")
            let body = try XCTUnwrap(request.bodyStreamData())
            let json = try XCTUnwrap(JSONSerialization.jsonObject(with: body) as? [String: Any])
            XCTAssertEqual(json["model"] as? String, "gpt-4o-mini")
            let messages = try XCTUnwrap(json["messages"] as? [[String: Any]])
            XCTAssertEqual(messages.count, 1)
            XCTAssertEqual(messages[0]["role"] as? String, "user")
            let content = try XCTUnwrap(messages[0]["content"] as? String)
            XCTAssertTrue(content.contains("I want go home"))
            XCTAssertTrue(content.contains("fluent"))

            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
            let payload = """
            {"choices":[{"message":{"content":"I want to go home"}}]}
            """.data(using: .utf8)!
            return (response, payload)
        }

        let service = OpenAICorrectionService(apiKey: "test-key", model: "gpt-4o-mini", session: session)
        let result = try await service.correct("I want go home", mode: .polish, style: .casual)
        XCTAssertEqual(result.original, "I want go home")
        XCTAssertEqual(result.corrected, "I want to go home")
        XCTAssertEqual(result.mode, .polish)
        XCTAssertEqual(result.style, .casual)
    }

    func test_translate_usesTranslatePrompt() async throws {
        MockURLProtocol.handler = { request in
            let body = try XCTUnwrap(request.bodyStreamData())
            let json = try XCTUnwrap(JSONSerialization.jsonObject(with: body) as? [String: Any])
            let messages = try XCTUnwrap(json["messages"] as? [[String: Any]])
            let content = try XCTUnwrap(messages[0]["content"] as? String)
            XCTAssertTrue(content.contains("Translate"))
            XCTAssertTrue(content.contains("집에"))
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
            let payload = """
            {"choices":[{"message":{"content":"I want to go home"}}]}
            """.data(using: .utf8)!
            return (response, payload)
        }
        let service = OpenAICorrectionService(apiKey: "test-key", model: "gpt-4o-mini", session: session)
        let result = try await service.correct("집에 가고 싶어", mode: .translate, style: .casual)
        XCTAssertEqual(result.corrected, "I want to go home")
        XCTAssertEqual(result.mode, .translate)
        XCTAssertEqual(result.style, .casual)
    }

    func test_401_throwsInvalidAPIKey() async {
        MockURLProtocol.handler = { request in
            let response = HTTPURLResponse(url: request.url!, statusCode: 401, httpVersion: nil, headerFields: nil)!
            return (response, Data())
        }
        let service = OpenAICorrectionService(apiKey: "bad", model: "gpt-4o-mini", session: session)
        do {
            _ = try await service.correct("hi", mode: .polish, style: .casual)
            XCTFail("expected invalidAPIKey")
        } catch let error as CorrectionError {
            XCTAssertEqual(error, .invalidAPIKey)
        } catch {
            XCTFail("wrong error: \(error)")
        }
    }

    func test_429_throwsRateLimited() async {
        MockURLProtocol.handler = { request in
            let response = HTTPURLResponse(url: request.url!, statusCode: 429, httpVersion: nil, headerFields: nil)!
            return (response, Data())
        }
        let service = OpenAICorrectionService(apiKey: "k", model: "gpt-4o-mini", session: session)
        do {
            _ = try await service.correct("hi", mode: .polish, style: .casual)
            XCTFail("expected rateLimited")
        } catch let error as CorrectionError {
            XCTAssertEqual(error, .rateLimited)
        } catch {
            XCTFail("wrong error: \(error)")
        }
    }

    func test_500_throwsServerError() async {
        MockURLProtocol.handler = { request in
            let response = HTTPURLResponse(url: request.url!, statusCode: 500, httpVersion: nil, headerFields: nil)!
            return (response, "boom".data(using: .utf8)!)
        }
        let service = OpenAICorrectionService(apiKey: "k", model: "gpt-4o-mini", session: session)
        do {
            _ = try await service.correct("hi", mode: .polish, style: .casual)
            XCTFail("expected server")
        } catch CorrectionError.server(let code, _) {
            XCTAssertEqual(code, 500)
        } catch {
            XCTFail("wrong error: \(error)")
        }
    }

    func test_200WithEmptyChoices_throwsEmptyResponse() async {
        MockURLProtocol.handler = { request in
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
            return (response, #"{"choices":[]}"#.data(using: .utf8)!)
        }
        let service = OpenAICorrectionService(apiKey: "k", model: "gpt-4o-mini", session: session)
        do {
            _ = try await service.correct("hi", mode: .polish, style: .casual)
            XCTFail("expected emptyResponse")
        } catch let error as CorrectionError {
            XCTAssertEqual(error, .emptyResponse)
        } catch {
            XCTFail("wrong error: \(error)")
        }
    }

    func test_trimsWhitespaceAndQuotesFromResponse() async throws {
        MockURLProtocol.handler = { request in
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
            let payload = """
            {"choices":[{"message":{"content":"  \\"I want to go home\\"  "}}]}
            """.data(using: .utf8)!
            return (response, payload)
        }
        let service = OpenAICorrectionService(apiKey: "k", model: "gpt-4o-mini", session: session)
        let result = try await service.correct("I want go home", mode: .polish, style: .casual)
        XCTAssertEqual(result.corrected, "I want to go home")
    }

    // MARK: - Style branching

    func test_casualStyle_promptIncludesContractionGuidance() async throws {
        let prompt = try await capturePrompt(mode: .polish, style: .casual)
        XCTAssertTrue(prompt.contains("Casual chat tone"))
        XCTAssertTrue(prompt.contains("contractions"))
    }

    func test_formalStyle_promptIncludesFormalGuidance() async throws {
        let prompt = try await capturePrompt(mode: .polish, style: .formal)
        XCTAssertTrue(prompt.contains("Formal register"))
        XCTAssertTrue(prompt.contains("Avoid contractions"))
    }

    func test_conciseStyle_promptIncludesConciseGuidance() async throws {
        let prompt = try await capturePrompt(mode: .polish, style: .concise)
        XCTAssertTrue(prompt.contains("Concise"))
        XCTAssertTrue(prompt.contains("shorter"))
    }

    func test_styleIsRoundTrippedOnResult() async throws {
        MockURLProtocol.handler = { request in
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
            let payload = #"{"choices":[{"message":{"content":"ok"}}]}"#.data(using: .utf8)!
            return (response, payload)
        }
        let service = OpenAICorrectionService(apiKey: "k", model: "gpt-4o-mini", session: session)
        let result = try await service.correct("hi", mode: .polish, style: .formal)
        XCTAssertEqual(result.style, .formal)
    }

    // MARK: - Helpers

    private func capturePrompt(mode: CorrectionMode, style: CorrectionStyle) async throws -> String {
        var captured: String = ""
        MockURLProtocol.handler = { request in
            let body = try XCTUnwrap(request.bodyStreamData())
            let json = try XCTUnwrap(JSONSerialization.jsonObject(with: body) as? [String: Any])
            let messages = try XCTUnwrap(json["messages"] as? [[String: Any]])
            captured = try XCTUnwrap(messages[0]["content"] as? String)
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
            let payload = #"{"choices":[{"message":{"content":"ok"}}]}"#.data(using: .utf8)!
            return (response, payload)
        }
        let service = OpenAICorrectionService(apiKey: "k", model: "gpt-4o-mini", session: session)
        _ = try await service.correct("sample input", mode: mode, style: style)
        return captured
    }
}

// MARK: - Test helpers

final class MockURLProtocol: URLProtocol {
    static var handler: ((URLRequest) throws -> (HTTPURLResponse, Data))?

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        guard let handler = MockURLProtocol.handler else {
            client?.urlProtocol(self, didFailWithError: URLError(.badServerResponse))
            return
        }
        do {
            let (response, data) = try handler(request)
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: data)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }

    override func stopLoading() {}
}

extension URLRequest {
    /// URLSession strips httpBody when sent; it arrives as httpBodyStream in URLProtocol.
    func bodyStreamData() -> Data? {
        if let body = httpBody { return body }
        guard let stream = httpBodyStream else { return nil }
        stream.open()
        defer { stream.close() }
        var data = Data()
        let bufferSize = 1024
        let buffer = UnsafeMutablePointer<UInt8>.allocate(capacity: bufferSize)
        defer { buffer.deallocate() }
        while stream.hasBytesAvailable {
            let read = stream.read(buffer, maxLength: bufferSize)
            if read <= 0 { break }
            data.append(buffer, count: read)
        }
        return data
    }
}
