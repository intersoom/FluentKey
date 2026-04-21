# FluentKey Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a macOS menu-bar app that corrects the currently selected text into fluent English (or translates Korean to fluent English) via a global hotkey, shows the suggestion in a floating panel, and replaces the selection on confirmation.

**Architecture:** Swift 5.9+ / SwiftUI + AppKit, `LSUIElement` menu-bar app, minimum macOS 13 (Ventura). Core (pure logic), System (macOS API wrappers behind protocols), UI (SwiftUI panels), and Storage (Keychain + UserDefaults) are separated; orchestration lives in `CorrectionCoordinator`. OpenAI Chat Completions is the correction backend, called directly from the app with a user-supplied API key stored in the Keychain.

**Tech Stack:** Swift 5.9, SwiftUI, AppKit, Carbon (`RegisterEventHotKey`), CoreGraphics (`CGEvent`), Security.framework (Keychain), XCTest, XcodeGen (project generation).

**Spec:** `docs/superpowers/specs/2026-04-21-fluentkey-design.md`

**Repository layout produced by this plan:**

```
FluentKey/
├── project.yml                              // XcodeGen config
├── FluentKey.xcodeproj                      // Generated (not committed)
├── Sources/
│   ├── App/
│   │   ├── FluentKeyApp.swift
│   │   ├── AppDelegate.swift
│   │   └── CorrectionCoordinator.swift
│   ├── Core/
│   │   ├── LanguageDetector.swift
│   │   ├── DiffBuilder.swift
│   │   ├── CorrectionTypes.swift
│   │   ├── CorrectionService.swift
│   │   └── OpenAICorrectionService.swift
│   ├── Storage/
│   │   ├── SecureStore.swift
│   │   ├── KeychainStore.swift
│   │   └── Preferences.swift
│   ├── System/
│   │   ├── KeyboardSimulator.swift
│   │   ├── SelectionReader.swift
│   │   ├── TextReplacer.swift
│   │   ├── GlobalHotKey.swift
│   │   └── AccessibilityPermission.swift
│   ├── UI/
│   │   ├── CorrectionPanel.swift
│   │   ├── CorrectionPanelController.swift
│   │   └── SettingsView.swift
│   └── Resources/
│       └── Info.plist
└── Tests/
    ├── LanguageDetectorTests.swift
    ├── DiffBuilderTests.swift
    ├── OpenAICorrectionServiceTests.swift
    ├── KeychainStoreTests.swift
    └── PreferencesTests.swift
```

---

## Task 1: Project scaffold with XcodeGen

**Files:**
- Create: `project.yml`
- Create: `.gitignore`
- Create: `Sources/Resources/Info.plist`
- Create: `Sources/App/FluentKeyApp.swift` (minimal placeholder)

- [ ] **Step 1: Install XcodeGen (one-time)**

Run:
```
brew list xcodegen >/dev/null 2>&1 || brew install xcodegen
xcodegen --version
```
Expected: a version like `2.38.0` or later.

- [ ] **Step 2: Write `.gitignore`**

Create `/Users/soomin/Desktop/Github/FluentKey/.gitignore`:
```
.DS_Store
*.xcodeproj
xcuserdata/
.build/
DerivedData/
*.xcuserstate
```

- [ ] **Step 3: Write `project.yml`**

Create `/Users/soomin/Desktop/Github/FluentKey/project.yml`:
```yaml
name: FluentKey
options:
  bundleIdPrefix: com.fluentkey
  deploymentTarget:
    macOS: "13.0"
settings:
  base:
    SWIFT_VERSION: "5.9"
    MACOSX_DEPLOYMENT_TARGET: "13.0"
targets:
  FluentKey:
    type: application
    platform: macOS
    sources:
      - path: Sources
    info:
      path: Sources/Resources/Info.plist
      properties:
        LSUIElement: true
        CFBundleName: FluentKey
        CFBundleDisplayName: FluentKey
        CFBundleIdentifier: com.fluentkey.app
        CFBundleShortVersionString: "0.1.0"
        CFBundleVersion: "1"
        NSHumanReadableCopyright: ""
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.fluentkey.app
        CODE_SIGN_STYLE: Automatic
        CODE_SIGN_IDENTITY: "-"
  FluentKeyTests:
    type: bundle.unit-test
    platform: macOS
    sources:
      - path: Tests
    dependencies:
      - target: FluentKey
    settings:
      base:
        BUNDLE_LOADER: "$(TEST_HOST)"
        TEST_HOST: "$(BUILT_PRODUCTS_DIR)/FluentKey.app/Contents/MacOS/FluentKey"
schemes:
  FluentKey:
    build:
      targets:
        FluentKey: all
        FluentKeyTests: [test]
    test:
      targets:
        - FluentKeyTests
```

- [ ] **Step 4: Create minimal `Info.plist`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Resources/Info.plist`:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict/></plist>
```
(XcodeGen will populate the real keys from `project.yml`.)

- [ ] **Step 5: Create placeholder `FluentKeyApp.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/App/FluentKeyApp.swift`:
```swift
import SwiftUI

@main
struct FluentKeyApp: App {
    var body: some Scene {
        Settings {
            EmptyView()
        }
    }
}
```

- [ ] **Step 6: Generate project and build**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **` (no errors).

- [ ] **Step 7: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add .gitignore project.yml Sources && git commit -m "chore: scaffold FluentKey Xcode project with XcodeGen"
```

---

## Task 2: LanguageDetector (TDD)

**Files:**
- Create: `Sources/Core/LanguageDetector.swift`
- Create: `Tests/LanguageDetectorTests.swift`

- [ ] **Step 1: Write failing tests**

Create `/Users/soomin/Desktop/Github/FluentKey/Tests/LanguageDetectorTests.swift`:
```swift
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
```

- [ ] **Step 2: Regenerate project and run tests (expected to fail)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/LanguageDetectorTests 2>&1 | tail -20
```
Expected: compile error (`LanguageDetector` not defined) or `TEST FAILED`.

- [ ] **Step 3: Implement `LanguageDetector`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Core/LanguageDetector.swift`:
```swift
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
```

- [ ] **Step 4: Run tests (expected to pass)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/LanguageDetectorTests 2>&1 | tail -5
```
Expected: `Test Suite 'LanguageDetectorTests' passed`.

- [ ] **Step 5: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/Core/LanguageDetector.swift Tests/LanguageDetectorTests.swift && git commit -m "feat(core): add LanguageDetector with Hangul ratio heuristic"
```

---

## Task 3: DiffBuilder (TDD)

**Files:**
- Create: `Sources/Core/DiffBuilder.swift`
- Create: `Tests/DiffBuilderTests.swift`

- [ ] **Step 1: Write failing tests**

Create `/Users/soomin/Desktop/Github/FluentKey/Tests/DiffBuilderTests.swift`:
```swift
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
```

- [ ] **Step 2: Run tests (expected to fail with compile error)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/DiffBuilderTests 2>&1 | tail -20
```
Expected: compile error (`DiffBuilder` not defined).

- [ ] **Step 3: Implement `DiffBuilder`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Core/DiffBuilder.swift`:
```swift
import Foundation

enum DiffToken: Equatable {
    case equal(String)
    case inserted(String)
    case removed(String)
}

enum DiffBuilder {
    static func tokens(original: String, corrected: String) -> [DiffToken] {
        let a = splitToWords(original)
        let b = splitToWords(corrected)
        let lcs = longestCommonSubsequence(a, b)
        return merge(a: a, b: b, lcs: lcs)
    }

    private static func splitToWords(_ text: String) -> [String] {
        // Keep trailing whitespace attached so reconstruction preserves spacing.
        var result: [String] = []
        var current = ""
        for ch in text {
            current.append(ch)
            if ch.isWhitespace {
                result.append(current)
                current = ""
            }
        }
        if !current.isEmpty { result.append(current) }
        return result
    }

    private static func longestCommonSubsequence(_ a: [String], _ b: [String]) -> [String] {
        let n = a.count, m = b.count
        var dp = Array(repeating: Array(repeating: 0, count: m + 1), count: n + 1)
        for i in 0..<n {
            for j in 0..<m {
                dp[i + 1][j + 1] = a[i] == b[j]
                    ? dp[i][j] + 1
                    : max(dp[i][j + 1], dp[i + 1][j])
            }
        }
        var i = n, j = m
        var result: [String] = []
        while i > 0 && j > 0 {
            if a[i - 1] == b[j - 1] {
                result.append(a[i - 1])
                i -= 1; j -= 1
            } else if dp[i - 1][j] >= dp[i][j - 1] {
                i -= 1
            } else {
                j -= 1
            }
        }
        return result.reversed()
    }

    private static func merge(a: [String], b: [String], lcs: [String]) -> [DiffToken] {
        var result: [DiffToken] = []
        var i = 0, j = 0, k = 0
        var equalBuffer = ""

        func flushEqual() {
            if !equalBuffer.isEmpty {
                result.append(.equal(equalBuffer))
                equalBuffer = ""
            }
        }

        while k < lcs.count {
            var removed = ""
            while i < a.count && a[i] != lcs[k] {
                removed += a[i]; i += 1
            }
            var inserted = ""
            while j < b.count && b[j] != lcs[k] {
                inserted += b[j]; j += 1
            }
            if !removed.isEmpty { flushEqual(); result.append(.removed(removed)) }
            if !inserted.isEmpty { flushEqual(); result.append(.inserted(inserted)) }
            equalBuffer += a[i]
            i += 1; j += 1; k += 1
        }
        var tailRemoved = ""
        while i < a.count { tailRemoved += a[i]; i += 1 }
        var tailInserted = ""
        while j < b.count { tailInserted += b[j]; j += 1 }
        flushEqual()
        if !tailRemoved.isEmpty { result.append(.removed(tailRemoved)) }
        if !tailInserted.isEmpty { result.append(.inserted(tailInserted)) }
        return result
    }
}
```

- [ ] **Step 4: Run tests (expected to pass)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/DiffBuilderTests 2>&1 | tail -5
```
Expected: `Test Suite 'DiffBuilderTests' passed`.

- [ ] **Step 5: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/Core/DiffBuilder.swift Tests/DiffBuilderTests.swift && git commit -m "feat(core): add DiffBuilder for word-level diff tokens"
```

---

## Task 4: Correction types and service protocol

**Files:**
- Create: `Sources/Core/CorrectionTypes.swift`
- Create: `Sources/Core/CorrectionService.swift`

- [ ] **Step 1: Write `CorrectionTypes.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Core/CorrectionTypes.swift`:
```swift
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
```

- [ ] **Step 2: Write `CorrectionService.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Core/CorrectionService.swift`:
```swift
import Foundation

protocol CorrectionService {
    func correct(_ text: String, mode: CorrectionMode) async throws -> CorrectionResult
}
```

- [ ] **Step 3: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 4: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/Core/CorrectionTypes.swift Sources/Core/CorrectionService.swift && git commit -m "feat(core): add CorrectionService protocol and types"
```

---

## Task 5: OpenAICorrectionService (TDD with URLProtocol mock)

**Files:**
- Create: `Sources/Core/OpenAICorrectionService.swift`
- Create: `Tests/OpenAICorrectionServiceTests.swift`

- [ ] **Step 1: Write failing tests**

Create `/Users/soomin/Desktop/Github/FluentKey/Tests/OpenAICorrectionServiceTests.swift`:
```swift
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
        let result = try await service.correct("I want go home", mode: .polish)
        XCTAssertEqual(result.original, "I want go home")
        XCTAssertEqual(result.corrected, "I want to go home")
        XCTAssertEqual(result.mode, .polish)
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
        let result = try await service.correct("집에 가고 싶어", mode: .translate)
        XCTAssertEqual(result.corrected, "I want to go home")
        XCTAssertEqual(result.mode, .translate)
    }

    func test_401_throwsInvalidAPIKey() async {
        MockURLProtocol.handler = { request in
            let response = HTTPURLResponse(url: request.url!, statusCode: 401, httpVersion: nil, headerFields: nil)!
            return (response, Data())
        }
        let service = OpenAICorrectionService(apiKey: "bad", model: "gpt-4o-mini", session: session)
        do {
            _ = try await service.correct("hi", mode: .polish)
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
            _ = try await service.correct("hi", mode: .polish)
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
            _ = try await service.correct("hi", mode: .polish)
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
            _ = try await service.correct("hi", mode: .polish)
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
        let result = try await service.correct("I want go home", mode: .polish)
        XCTAssertEqual(result.corrected, "I want to go home")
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
```

- [ ] **Step 2: Run tests (expected to fail with compile error)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/OpenAICorrectionServiceTests 2>&1 | tail -20
```
Expected: compile error (`OpenAICorrectionService` not defined).

- [ ] **Step 3: Implement `OpenAICorrectionService`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Core/OpenAICorrectionService.swift`:
```swift
import Foundation

final class OpenAICorrectionService: CorrectionService {
    private let apiKey: String
    private let model: String
    private let session: URLSession
    private let endpoint = URL(string: "https://api.openai.com/v1/chat/completions")!
    private let timeoutSeconds: TimeInterval = 10

    init(apiKey: String, model: String, session: URLSession = .shared) {
        self.apiKey = apiKey
        self.model = model
        self.session = session
    }

    func correct(_ text: String, mode: CorrectionMode) async throws -> CorrectionResult {
        guard !apiKey.isEmpty else { throw CorrectionError.missingAPIKey }

        let prompt = Self.prompt(for: mode, text: text)
        let body: [String: Any] = [
            "model": model,
            "temperature": 0.3,
            "max_tokens": 1000,
            "messages": [["role": "user", "content": prompt]]
        ]

        var request = URLRequest(url: endpoint, timeoutInterval: timeoutSeconds)
        request.httpMethod = "POST"
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch {
            throw CorrectionError.network(error.localizedDescription)
        }

        guard let http = response as? HTTPURLResponse else {
            throw CorrectionError.network("non-http response")
        }

        switch http.statusCode {
        case 200...299:
            break
        case 401, 403:
            throw CorrectionError.invalidAPIKey
        case 429:
            throw CorrectionError.rateLimited
        default:
            let message = String(data: data, encoding: .utf8) ?? ""
            throw CorrectionError.server(http.statusCode, message)
        }

        guard
            let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
            let choices = json["choices"] as? [[String: Any]],
            let first = choices.first,
            let message = first["message"] as? [String: Any],
            let content = message["content"] as? String
        else {
            throw CorrectionError.emptyResponse
        }

        let cleaned = sanitize(content)
        guard !cleaned.isEmpty else { throw CorrectionError.emptyResponse }
        return CorrectionResult(original: text, corrected: cleaned, mode: mode)
    }

    private func sanitize(_ raw: String) -> String {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.hasPrefix("\"") && s.hasSuffix("\"") && s.count >= 2 {
            s = String(s.dropFirst().dropLast())
        }
        return s.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private static func prompt(for mode: CorrectionMode, text: String) -> String {
        switch mode {
        case .polish:
            return """
            You are an English writing assistant. Rewrite the given text in fluent, \
            natural, native-sounding English. Keep the original meaning and tone. \
            Preserve the register (casual stays casual, formal stays formal). \
            Return ONLY the corrected sentence. No explanations, no quotes.

            Text: \(text)
            """
        case .translate:
            return """
            Translate the following Korean text into fluent, natural English as a \
            native speaker would write it. Preserve the tone and register. \
            Return ONLY the English translation. No explanations, no quotes.

            Text: \(text)
            """
        }
    }
}
```

- [ ] **Step 4: Run tests (expected to pass)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/OpenAICorrectionServiceTests 2>&1 | tail -10
```
Expected: `Test Suite 'OpenAICorrectionServiceTests' passed`.

- [ ] **Step 5: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/Core/OpenAICorrectionService.swift Tests/OpenAICorrectionServiceTests.swift && git commit -m "feat(core): add OpenAICorrectionService with URLProtocol-mocked tests"
```

---

## Task 6: SecureStore protocol + KeychainStore

**Files:**
- Create: `Sources/Storage/SecureStore.swift`
- Create: `Sources/Storage/KeychainStore.swift`
- Create: `Tests/KeychainStoreTests.swift`

- [ ] **Step 1: Write `SecureStore.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Storage/SecureStore.swift`:
```swift
import Foundation

protocol SecureStore {
    func setString(_ value: String, for key: String) throws
    func string(for key: String) throws -> String?
    func remove(_ key: String) throws
}

final class InMemorySecureStore: SecureStore {
    private var storage: [String: String] = [:]

    func setString(_ value: String, for key: String) throws { storage[key] = value }
    func string(for key: String) throws -> String? { storage[key] }
    func remove(_ key: String) throws { storage.removeValue(forKey: key) }
}
```

- [ ] **Step 2: Write failing tests for `KeychainStore`**

Create `/Users/soomin/Desktop/Github/FluentKey/Tests/KeychainStoreTests.swift`:
```swift
import XCTest
@testable import FluentKey

final class KeychainStoreTests: XCTestCase {

    private let testService = "com.fluentkey.tests"
    private var store: KeychainStore!

    override func setUp() {
        super.setUp()
        store = KeychainStore(service: testService)
        try? store.remove("api_key")
    }

    override func tearDown() {
        try? store.remove("api_key")
        super.tearDown()
    }

    func test_setAndGet_roundTrip() throws {
        try store.setString("sk-123", for: "api_key")
        XCTAssertEqual(try store.string(for: "api_key"), "sk-123")
    }

    func test_overwrite_replacesValue() throws {
        try store.setString("first", for: "api_key")
        try store.setString("second", for: "api_key")
        XCTAssertEqual(try store.string(for: "api_key"), "second")
    }

    func test_remove_deletesValue() throws {
        try store.setString("sk", for: "api_key")
        try store.remove("api_key")
        XCTAssertNil(try store.string(for: "api_key"))
    }

    func test_getMissingKey_returnsNil() throws {
        XCTAssertNil(try store.string(for: "missing"))
    }
}
```

- [ ] **Step 3: Run tests (expected to fail)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/KeychainStoreTests 2>&1 | tail -10
```
Expected: compile error (`KeychainStore` not defined).

- [ ] **Step 4: Implement `KeychainStore`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Storage/KeychainStore.swift`:
```swift
import Foundation
import Security

enum KeychainError: Error, Equatable {
    case osStatus(OSStatus)
    case unexpectedData
}

final class KeychainStore: SecureStore {
    private let service: String

    init(service: String = "com.fluentkey.app") {
        self.service = service
    }

    func setString(_ value: String, for key: String) throws {
        let data = Data(value.utf8)
        var query = baseQuery(for: key)
        let status = SecItemCopyMatching(query as CFDictionary, nil)
        switch status {
        case errSecSuccess:
            let update: [CFString: Any] = [kSecValueData: data]
            let updateStatus = SecItemUpdate(query as CFDictionary, update as CFDictionary)
            if updateStatus != errSecSuccess { throw KeychainError.osStatus(updateStatus) }
        case errSecItemNotFound:
            query[kSecValueData] = data
            let addStatus = SecItemAdd(query as CFDictionary, nil)
            if addStatus != errSecSuccess { throw KeychainError.osStatus(addStatus) }
        default:
            throw KeychainError.osStatus(status)
        }
    }

    func string(for key: String) throws -> String? {
        var query = baseQuery(for: key)
        query[kSecReturnData] = true
        query[kSecMatchLimit] = kSecMatchLimitOne
        var out: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &out)
        switch status {
        case errSecSuccess:
            guard let data = out as? Data, let string = String(data: data, encoding: .utf8) else {
                throw KeychainError.unexpectedData
            }
            return string
        case errSecItemNotFound:
            return nil
        default:
            throw KeychainError.osStatus(status)
        }
    }

    func remove(_ key: String) throws {
        let query = baseQuery(for: key)
        let status = SecItemDelete(query as CFDictionary)
        if status != errSecSuccess && status != errSecItemNotFound {
            throw KeychainError.osStatus(status)
        }
    }

    private func baseQuery(for key: String) -> [CFString: Any] {
        [
            kSecClass: kSecClassGenericPassword,
            kSecAttrService: service,
            kSecAttrAccount: key
        ]
    }
}
```

- [ ] **Step 5: Run tests (expected to pass)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/KeychainStoreTests 2>&1 | tail -5
```
Expected: `Test Suite 'KeychainStoreTests' passed`.

- [ ] **Step 6: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/Storage/SecureStore.swift Sources/Storage/KeychainStore.swift Tests/KeychainStoreTests.swift && git commit -m "feat(storage): add SecureStore protocol and KeychainStore impl"
```

---

## Task 7: Preferences (TDD)

**Files:**
- Create: `Sources/Storage/Preferences.swift`
- Create: `Tests/PreferencesTests.swift`

Stores non-secret settings: hotkey binding and model name. Uses injectable `UserDefaults` suite for testability.

- [ ] **Step 1: Write failing tests**

Create `/Users/soomin/Desktop/Github/FluentKey/Tests/PreferencesTests.swift`:
```swift
import XCTest
@testable import FluentKey

final class PreferencesTests: XCTestCase {

    private var defaults: UserDefaults!
    private var prefs: Preferences!

    override func setUp() {
        super.setUp()
        let suite = "com.fluentkey.tests.\(UUID().uuidString)"
        defaults = UserDefaults(suiteName: suite)!
        prefs = Preferences(defaults: defaults)
    }

    override func tearDown() {
        defaults.removePersistentDomain(forName: defaults.dictionaryRepresentation().keys.first ?? "")
        prefs = nil
        defaults = nil
        super.tearDown()
    }

    func test_defaultHotkey_isControlOptionC() {
        // keyCode 8 == "c"; modifier mask == control + option
        let expected = HotKeyBinding(keyCode: 8, modifiers: [.control, .option])
        XCTAssertEqual(prefs.hotkey, expected)
    }

    func test_defaultModel_isGpt4oMini() {
        XCTAssertEqual(prefs.model, "gpt-4o-mini")
    }

    func test_setHotkey_persists() {
        let binding = HotKeyBinding(keyCode: 14, modifiers: [.command, .shift])
        prefs.hotkey = binding
        let reloaded = Preferences(defaults: defaults)
        XCTAssertEqual(reloaded.hotkey, binding)
    }

    func test_setModel_persists() {
        prefs.model = "gpt-4o"
        let reloaded = Preferences(defaults: defaults)
        XCTAssertEqual(reloaded.model, "gpt-4o")
    }
}
```

- [ ] **Step 2: Run tests (expected to fail with compile error)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/PreferencesTests 2>&1 | tail -10
```
Expected: compile error (`Preferences`/`HotKeyBinding` not defined).

- [ ] **Step 3: Implement `Preferences`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/Storage/Preferences.swift`:
```swift
import Foundation
import Carbon.HIToolbox

struct HotKeyModifiers: OptionSet, Codable, Equatable {
    let rawValue: UInt32
    static let command = HotKeyModifiers(rawValue: UInt32(cmdKey))
    static let option  = HotKeyModifiers(rawValue: UInt32(optionKey))
    static let control = HotKeyModifiers(rawValue: UInt32(controlKey))
    static let shift   = HotKeyModifiers(rawValue: UInt32(shiftKey))
}

struct HotKeyBinding: Codable, Equatable {
    let keyCode: UInt32
    let modifiers: HotKeyModifiers
}

final class Preferences {
    private enum Keys {
        static let hotkey = "hotkey"
        static let model = "model"
    }

    static let defaultHotkey = HotKeyBinding(
        keyCode: UInt32(kVK_ANSI_C),
        modifiers: [.control, .option]
    )
    static let defaultModel = "gpt-4o-mini"

    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var hotkey: HotKeyBinding {
        get {
            guard
                let data = defaults.data(forKey: Keys.hotkey),
                let decoded = try? JSONDecoder().decode(HotKeyBinding.self, from: data)
            else { return Self.defaultHotkey }
            return decoded
        }
        set {
            let data = try? JSONEncoder().encode(newValue)
            defaults.set(data, forKey: Keys.hotkey)
        }
    }

    var model: String {
        get { defaults.string(forKey: Keys.model) ?? Self.defaultModel }
        set { defaults.set(newValue, forKey: Keys.model) }
    }
}
```

- [ ] **Step 4: Run tests (expected to pass)**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' -only-testing:FluentKeyTests/PreferencesTests 2>&1 | tail -5
```
Expected: `Test Suite 'PreferencesTests' passed`.

- [ ] **Step 5: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/Storage/Preferences.swift Tests/PreferencesTests.swift && git commit -m "feat(storage): add Preferences with hotkey binding and model selection"
```

---

## Task 8: KeyboardSimulator (protocol + CGEvent impl)

**Files:**
- Create: `Sources/System/KeyboardSimulator.swift`

No unit tests: wraps `CGEvent` which is impossible to assert against without actually posting key events. Smoke-verified during end-to-end manual QA.

- [ ] **Step 1: Write `KeyboardSimulator.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/System/KeyboardSimulator.swift`:
```swift
import Carbon.HIToolbox
import CoreGraphics

protocol KeyboardSimulating {
    func simulateCommand(_ key: CommandKey) async
}

enum CommandKey {
    case copy   // cmd+c
    case paste  // cmd+v
}

final class KeyboardSimulator: KeyboardSimulating {
    func simulateCommand(_ key: CommandKey) async {
        let keyCode: CGKeyCode = {
            switch key {
            case .copy:  return CGKeyCode(kVK_ANSI_C)
            case .paste: return CGKeyCode(kVK_ANSI_V)
            }
        }()
        let source = CGEventSource(stateID: .combinedSessionState)
        let down = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: true)
        let up   = CGEvent(keyboardEventSource: source, virtualKey: keyCode, keyDown: false)
        down?.flags = .maskCommand
        up?.flags = .maskCommand
        down?.post(tap: .cghidEventTap)
        up?.post(tap: .cghidEventTap)
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/System/KeyboardSimulator.swift && git commit -m "feat(system): add KeyboardSimulator for cmd+c / cmd+v synthesis"
```

---

## Task 9: SelectionReader

**Files:**
- Create: `Sources/System/SelectionReader.swift`

Reads current selection by simulating ⌘C against a backed-up pasteboard, polling for a changeCount bump, and restoring the pasteboard afterward.

- [ ] **Step 1: Write `SelectionReader.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/System/SelectionReader.swift`:
```swift
import AppKit

protocol SelectionReading {
    /// Returns the text that was selected at the time of the call.
    /// - Throws: `SelectionError.nothingSelected` if no text could be read.
    func readSelection() async throws -> String
}

enum SelectionError: Error, Equatable {
    case nothingSelected
}

final class SelectionReader: SelectionReading {
    private let keyboard: KeyboardSimulating
    private let pasteboard: NSPasteboard
    private let pollInterval: TimeInterval = 0.01
    private let maxWait: TimeInterval = 0.3

    init(keyboard: KeyboardSimulating, pasteboard: NSPasteboard = .general) {
        self.keyboard = keyboard
        self.pasteboard = pasteboard
    }

    func readSelection() async throws -> String {
        let snapshot = PasteboardSnapshot.take(from: pasteboard)
        let startCount = pasteboard.changeCount
        defer { snapshot.restore(to: pasteboard) }

        await keyboard.simulateCommand(.copy)

        let deadline = Date().addingTimeInterval(maxWait)
        while Date() < deadline {
            if pasteboard.changeCount != startCount,
               let str = pasteboard.string(forType: .string),
               !str.isEmpty {
                return str
            }
            try? await Task.sleep(nanoseconds: UInt64(pollInterval * 1_000_000_000))
        }
        throw SelectionError.nothingSelected
    }
}

struct PasteboardSnapshot {
    let items: [[NSPasteboard.PasteboardType: Data]]

    static func take(from pasteboard: NSPasteboard) -> PasteboardSnapshot {
        let captured: [[NSPasteboard.PasteboardType: Data]] = (pasteboard.pasteboardItems ?? []).map { item in
            var dict: [NSPasteboard.PasteboardType: Data] = [:]
            for type in item.types {
                if let data = item.data(forType: type) {
                    dict[type] = data
                }
            }
            return dict
        }
        return PasteboardSnapshot(items: captured)
    }

    func restore(to pasteboard: NSPasteboard) {
        pasteboard.clearContents()
        let rehydrated: [NSPasteboardItem] = items.map { dict in
            let item = NSPasteboardItem()
            for (type, data) in dict {
                item.setData(data, forType: type)
            }
            return item
        }
        if !rehydrated.isEmpty {
            pasteboard.writeObjects(rehydrated)
        }
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/System/SelectionReader.swift && git commit -m "feat(system): add SelectionReader with pasteboard snapshot restore"
```

---

## Task 10: TextReplacer

**Files:**
- Create: `Sources/System/TextReplacer.swift`

Replaces the current selection with the provided text, then restores the original clipboard. If paste fails (focus lost), leaves the corrected text on the clipboard and surfaces that outcome via a return value.

- [ ] **Step 1: Write `TextReplacer.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/System/TextReplacer.swift`:
```swift
import AppKit

enum ReplaceOutcome {
    case replaced
    case leftOnClipboard  // paste did not take effect; text is in pasteboard instead
}

protocol TextReplacing {
    func replace(with text: String) async -> ReplaceOutcome
}

final class TextReplacer: TextReplacing {
    private let keyboard: KeyboardSimulating
    private let pasteboard: NSPasteboard
    private let settleDelay: TimeInterval = 0.10

    init(keyboard: KeyboardSimulating, pasteboard: NSPasteboard = .general) {
        self.keyboard = keyboard
        self.pasteboard = pasteboard
    }

    func replace(with text: String) async -> ReplaceOutcome {
        let snapshot = PasteboardSnapshot.take(from: pasteboard)
        let startCount = pasteboard.changeCount

        pasteboard.clearContents()
        pasteboard.setString(text, forType: .string)

        await keyboard.simulateCommand(.paste)
        try? await Task.sleep(nanoseconds: UInt64(settleDelay * 1_000_000_000))

        // Heuristic: if changeCount hasn't advanced past our write, the paste never fired.
        // We can't truly verify the target app accepted the paste, so we treat successful
        // pasteboard write + no immediate error as "replaced" and only flag failure if
        // the clipboard write itself was clobbered before we could post the paste.
        let pasteboardIntact = pasteboard.changeCount > startCount
        if !pasteboardIntact {
            return .leftOnClipboard
        }

        snapshot.restore(to: pasteboard)
        return .replaced
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/System/TextReplacer.swift && git commit -m "feat(system): add TextReplacer with clipboard restore invariant"
```

---

## Task 11: GlobalHotKey

**Files:**
- Create: `Sources/System/GlobalHotKey.swift`

Registers a system-wide hotkey using Carbon `RegisterEventHotKey`. Exposes a rebind method and an `onTrigger` callback.

- [ ] **Step 1: Write `GlobalHotKey.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/System/GlobalHotKey.swift`:
```swift
import Carbon.HIToolbox
import Foundation

final class GlobalHotKey {
    var onTrigger: (() -> Void)?

    private var hotKeyRef: EventHotKeyRef?
    private var handlerRef: EventHandlerRef?
    private static var shared: GlobalHotKey?

    init() {
        Self.shared = self
        installEventHandler()
    }

    deinit {
        unregister()
        if let handler = handlerRef { RemoveEventHandler(handler) }
    }

    func bind(_ binding: HotKeyBinding) {
        unregister()
        var ref: EventHotKeyRef?
        let id = EventHotKeyID(signature: OSType(0x464C4B59 /* 'FLKY' */), id: 1)
        let status = RegisterEventHotKey(
            binding.keyCode,
            binding.modifiers.rawValue,
            id,
            GetEventDispatcherTarget(),
            0,
            &ref
        )
        if status == noErr { hotKeyRef = ref }
    }

    private func unregister() {
        if let ref = hotKeyRef {
            UnregisterEventHotKey(ref)
            hotKeyRef = nil
        }
    }

    private func installEventHandler() {
        var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard),
                                 eventKind: UInt32(kEventHotKeyPressed))
        InstallEventHandler(GetEventDispatcherTarget(), { _, _, _ in
            GlobalHotKey.shared?.onTrigger?()
            return noErr
        }, 1, &spec, nil, &handlerRef)
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/System/GlobalHotKey.swift && git commit -m "feat(system): add GlobalHotKey via Carbon RegisterEventHotKey"
```

---

## Task 12: AccessibilityPermission

**Files:**
- Create: `Sources/System/AccessibilityPermission.swift`

- [ ] **Step 1: Write `AccessibilityPermission.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/System/AccessibilityPermission.swift`:
```swift
import AppKit
import ApplicationServices

enum AccessibilityPermission {
    static var isGranted: Bool {
        return AXIsProcessTrusted()
    }

    /// Prompts the system dialog asking the user to grant accessibility access.
    /// Returns the current state (may still be false immediately after prompt).
    @discardableResult
    static func prompt() -> Bool {
        let options = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        return AXIsProcessTrustedWithOptions(options)
    }

    static func openSystemSettings() {
        let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")!
        NSWorkspace.shared.open(url)
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/System/AccessibilityPermission.swift && git commit -m "feat(system): add AccessibilityPermission helper"
```

---

## Task 13: CorrectionPanel SwiftUI view

**Files:**
- Create: `Sources/UI/CorrectionPanel.swift`

Presentation-only view that renders original, corrected (with diff), and three buttons. Takes a `CorrectionPanelViewModel` for state and callbacks.

- [ ] **Step 1: Write `CorrectionPanel.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/UI/CorrectionPanel.swift`:
```swift
import SwiftUI

@MainActor
final class CorrectionPanelViewModel: ObservableObject {
    enum State {
        case loading
        case ready(CorrectionResult)
        case failed(String)
    }

    @Published var state: State = .loading

    let onReplace: (CorrectionResult) -> Void
    let onCopy: (CorrectionResult) -> Void
    let onCancel: () -> Void
    let onRetry: () -> Void

    init(
        onReplace: @escaping (CorrectionResult) -> Void,
        onCopy: @escaping (CorrectionResult) -> Void,
        onCancel: @escaping () -> Void,
        onRetry: @escaping () -> Void
    ) {
        self.onReplace = onReplace
        self.onCopy = onCopy
        self.onCancel = onCancel
        self.onRetry = onRetry
    }
}

struct CorrectionPanel: View {
    @ObservedObject var viewModel: CorrectionPanelViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            switch viewModel.state {
            case .loading:
                HStack {
                    ProgressView().scaleEffect(0.7)
                    Text("Correcting…").font(.callout).foregroundStyle(.secondary)
                }
            case .ready(let result):
                readyView(result)
            case .failed(let message):
                failedView(message)
            }
        }
        .padding(16)
        .frame(width: 440)
        .background(.regularMaterial)
        .cornerRadius(12)
    }

    @ViewBuilder
    private func readyView(_ result: CorrectionResult) -> some View {
        Text("Original").font(.caption).foregroundStyle(.secondary)
        Text(result.original)
            .font(.body)
            .foregroundStyle(.secondary)
            .textSelection(.enabled)

        Text(result.mode == .translate ? "Translated" : "Corrected")
            .font(.caption)
            .foregroundStyle(.secondary)

        DiffTextView(tokens: DiffBuilder.tokens(original: result.original, corrected: result.corrected))
            .textSelection(.enabled)

        HStack {
            Button("Cancel") { viewModel.onCancel() }
                .keyboardShortcut(.cancelAction)
            Spacer()
            Button("Copy") { viewModel.onCopy(result) }
                .keyboardShortcut("c", modifiers: [.command])
            Button("Replace") { viewModel.onReplace(result) }
                .keyboardShortcut(.defaultAction)
                .buttonStyle(.borderedProminent)
        }
    }

    @ViewBuilder
    private func failedView(_ message: String) -> some View {
        Text("Failed").font(.caption).foregroundStyle(.secondary)
        Text(message).font(.body)
        HStack {
            Button("Cancel") { viewModel.onCancel() }
                .keyboardShortcut(.cancelAction)
            Spacer()
            Button("Retry") { viewModel.onRetry() }
                .keyboardShortcut(.defaultAction)
                .buttonStyle(.borderedProminent)
        }
    }
}

private struct DiffTextView: View {
    let tokens: [DiffToken]

    var body: some View {
        tokens.reduce(Text("")) { acc, token in
            switch token {
            case .equal(let s):    return acc + Text(s)
            case .inserted(let s): return acc + Text(s).foregroundColor(.green).bold()
            case .removed(let s):  return acc + Text(s).strikethrough().foregroundColor(.red)
            }
        }
        .font(.body)
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/UI/CorrectionPanel.swift && git commit -m "feat(ui): add CorrectionPanel SwiftUI view with diff rendering"
```

---

## Task 14: CorrectionPanelController (NSPanel host)

**Files:**
- Create: `Sources/UI/CorrectionPanelController.swift`

Wraps `CorrectionPanel` in a floating `NSPanel`, positions it near the mouse cursor, and manages show/hide lifecycle.

- [ ] **Step 1: Write `CorrectionPanelController.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/UI/CorrectionPanelController.swift`:
```swift
import AppKit
import SwiftUI

@MainActor
final class CorrectionPanelController {
    private var panel: NSPanel?
    private var viewModel: CorrectionPanelViewModel?

    func show(viewModel: CorrectionPanelViewModel) {
        close()
        self.viewModel = viewModel

        let hosting = NSHostingController(rootView: CorrectionPanel(viewModel: viewModel))
        let panel = NSPanel(
            contentRect: .zero,
            styleMask: [.nonactivatingPanel, .titled, .closable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        panel.titleVisibility = .hidden
        panel.titlebarAppearsTransparent = true
        panel.isFloatingPanel = true
        panel.level = .floating
        panel.hidesOnDeactivate = false
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.contentViewController = hosting
        panel.setContentSize(hosting.view.fittingSize)
        panel.setFrameOrigin(preferredOrigin(for: panel))
        panel.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.panel = panel
    }

    func close() {
        panel?.close()
        panel = nil
        viewModel = nil
    }

    private func preferredOrigin(for panel: NSPanel) -> NSPoint {
        let mouse = NSEvent.mouseLocation
        let panelSize = panel.frame.size
        let screen = NSScreen.screens.first(where: { NSMouseInRect(mouse, $0.frame, false) }) ?? NSScreen.main
        guard let frame = screen?.visibleFrame else { return mouse }
        var origin = NSPoint(x: mouse.x + 16, y: mouse.y - panelSize.height - 16)
        origin.x = min(max(origin.x, frame.minX + 8), frame.maxX - panelSize.width - 8)
        origin.y = min(max(origin.y, frame.minY + 8), frame.maxY - panelSize.height - 8)
        return origin
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/UI/CorrectionPanelController.swift && git commit -m "feat(ui): add CorrectionPanelController for floating NSPanel"
```

---

## Task 15: SettingsView

**Files:**
- Create: `Sources/UI/SettingsView.swift`

API key field (masked), model picker, hotkey display (rebinding is deferred; shows current default for now), "Test" button.

- [ ] **Step 1: Write `SettingsView.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/UI/SettingsView.swift`:
```swift
import SwiftUI

@MainActor
final class SettingsViewModel: ObservableObject {
    @Published var apiKey: String = ""
    @Published var model: String
    @Published var testMessage: String?
    @Published var isTesting = false

    private let secureStore: SecureStore
    private let preferences: Preferences
    private let apiKeyKey = "openai_api_key"

    init(secureStore: SecureStore, preferences: Preferences) {
        self.secureStore = secureStore
        self.preferences = preferences
        self.model = preferences.model
        self.apiKey = (try? secureStore.string(for: apiKeyKey)) ?? ""
    }

    func save() {
        do {
            if apiKey.isEmpty {
                try secureStore.remove(apiKeyKey)
            } else {
                try secureStore.setString(apiKey, for: apiKeyKey)
            }
            preferences.model = model
            testMessage = "Saved."
        } catch {
            testMessage = "Save failed: \(error.localizedDescription)"
        }
    }

    func test() async {
        isTesting = true
        defer { isTesting = false }
        let service = OpenAICorrectionService(apiKey: apiKey, model: model)
        do {
            _ = try await service.correct("hello", mode: .polish)
            testMessage = "API key works."
        } catch CorrectionError.invalidAPIKey {
            testMessage = "Invalid API key."
        } catch {
            testMessage = "Test failed: \(error)"
        }
    }
}

struct SettingsView: View {
    @StateObject var viewModel: SettingsViewModel

    var body: some View {
        Form {
            Section("OpenAI") {
                SecureField("API Key", text: $viewModel.apiKey)
                Picker("Model", selection: $viewModel.model) {
                    Text("gpt-4o-mini").tag("gpt-4o-mini")
                    Text("gpt-4o").tag("gpt-4o")
                }
            }

            Section("Hotkey") {
                Text("⌃⌥C  (rebinding in a later version)")
                    .foregroundStyle(.secondary)
            }

            HStack {
                Button("Test") {
                    Task { await viewModel.test() }
                }
                .disabled(viewModel.apiKey.isEmpty || viewModel.isTesting)
                Button("Save") { viewModel.save() }
                    .keyboardShortcut(.defaultAction)
                if let message = viewModel.testMessage {
                    Text(message).foregroundStyle(.secondary).font(.callout)
                }
            }
        }
        .padding(20)
        .frame(width: 420)
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/UI/SettingsView.swift && git commit -m "feat(ui): add SettingsView with API key, model, and test"
```

---

## Task 16: CorrectionCoordinator (orchestrator)

**Files:**
- Create: `Sources/App/CorrectionCoordinator.swift`

Wires together `SelectionReader`, `LanguageDetector`, `CorrectionService`, `CorrectionPanelController`, and `TextReplacer`. Handles in-flight cancellation and debouncing.

- [ ] **Step 1: Write `CorrectionCoordinator.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/App/CorrectionCoordinator.swift`:
```swift
import AppKit
import SwiftUI

@MainActor
final class CorrectionCoordinator {
    private let selectionReader: SelectionReading
    private let textReplacer: TextReplacing
    private let panelController: CorrectionPanelController
    private let preferences: Preferences
    private let secureStore: SecureStore
    private let openSettings: () -> Void
    private let apiKeyKey = "openai_api_key"

    private var currentTask: Task<Void, Never>?
    private var lastTrigger: Date = .distantPast

    init(
        selectionReader: SelectionReading,
        textReplacer: TextReplacing,
        panelController: CorrectionPanelController,
        preferences: Preferences,
        secureStore: SecureStore,
        openSettings: @escaping () -> Void
    ) {
        self.selectionReader = selectionReader
        self.textReplacer = textReplacer
        self.panelController = panelController
        self.preferences = preferences
        self.secureStore = secureStore
        self.openSettings = openSettings
    }

    func trigger() {
        // Debounce duplicate hotkey presses within 200ms.
        if Date().timeIntervalSince(lastTrigger) < 0.2 { return }
        lastTrigger = Date()

        currentTask?.cancel()
        currentTask = Task { [weak self] in await self?.run() }
    }

    private func run() async {
        guard AccessibilityPermission.isGranted else {
            AccessibilityPermission.prompt()
            AccessibilityPermission.openSystemSettings()
            return
        }

        guard let apiKey = try? secureStore.string(for: apiKeyKey), !apiKey.isEmpty else {
            openSettings()
            return
        }

        let text: String
        do {
            text = try await selectionReader.readSelection()
        } catch {
            showHUD("Select text first")
            return
        }

        let mode: CorrectionMode = LanguageDetector.detect(text) == .korean ? .translate : .polish
        let service = OpenAICorrectionService(apiKey: apiKey, model: preferences.model)

        let viewModel = CorrectionPanelViewModel(
            onReplace: { [weak self] result in
                self?.panelController.close()
                Task { await self?.replace(with: result) }
            },
            onCopy: { [weak self] result in
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(result.corrected, forType: .string)
                self?.panelController.close()
            },
            onCancel: { [weak self] in self?.panelController.close() },
            onRetry: { [weak self] in
                self?.panelController.close()
                self?.trigger()
            }
        )

        panelController.show(viewModel: viewModel)

        do {
            let result = try await service.correct(text, mode: mode)
            if result.corrected == result.original {
                showHUD("Already fluent")
                panelController.close()
                return
            }
            viewModel.state = .ready(result)
        } catch CorrectionError.invalidAPIKey {
            viewModel.state = .failed("Invalid API key. Open Settings to fix.")
        } catch CorrectionError.rateLimited {
            viewModel.state = .failed("Rate limited. Try again shortly.")
        } catch CorrectionError.network(let msg) {
            viewModel.state = .failed("Network error: \(msg)")
        } catch {
            viewModel.state = .failed("Failed: \(error)")
        }
    }

    private func replace(with result: CorrectionResult) async {
        let outcome = await textReplacer.replace(with: result.corrected)
        if case .leftOnClipboard = outcome {
            showHUD("Copied to clipboard")
        }
    }

    private func showHUD(_ message: String) {
        let alert = NSAlert()
        alert.messageText = message
        alert.alertStyle = .informational
        alert.runModal()
    }
}
```

- [ ] **Step 2: Verify compilation**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`. The coordinator compiles standalone because it takes `openSettings` as a callback.

- [ ] **Step 3: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/App/CorrectionCoordinator.swift && git commit -m "feat(app): add CorrectionCoordinator orchestrator"
```

---

## Task 17: AppDelegate + FluentKeyApp wiring

**Files:**
- Modify: `Sources/App/FluentKeyApp.swift`
- Create: `Sources/App/AppDelegate.swift`

- [ ] **Step 1: Write `AppDelegate.swift`**

Create `/Users/soomin/Desktop/Github/FluentKey/Sources/App/AppDelegate.swift`:
```swift
import AppKit
import SwiftUI

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    private let preferences = Preferences()
    private let secureStore: SecureStore = KeychainStore()
    private let panelController = CorrectionPanelController()
    private let hotKey = GlobalHotKey()
    private let keyboard = KeyboardSimulator()

    private lazy var selectionReader: SelectionReading = SelectionReader(keyboard: keyboard)
    private lazy var textReplacer: TextReplacing = TextReplacer(keyboard: keyboard)

    private lazy var coordinator = CorrectionCoordinator(
        selectionReader: selectionReader,
        textReplacer: textReplacer,
        panelController: panelController,
        preferences: preferences,
        secureStore: secureStore,
        openSettings: { [weak self] in self?.openSettings() }
    )

    private var settingsWindow: NSWindow?
    private var statusItem: NSStatusItem?

    func applicationDidFinishLaunching(_ notification: Notification) {
        _ = AccessibilityPermission.prompt()

        hotKey.onTrigger = { [weak self] in
            Task { @MainActor in self?.coordinator.trigger() }
        }
        hotKey.bind(preferences.hotkey)

        installMenuBarItem()
    }

    @objc func openSettings() {
        if settingsWindow == nil {
            let viewModel = SettingsViewModel(secureStore: secureStore, preferences: preferences)
            let hosting = NSHostingController(rootView: SettingsView(viewModel: viewModel))
            let window = NSWindow(contentViewController: hosting)
            window.title = "FluentKey Settings"
            window.styleMask = [.titled, .closable]
            window.isReleasedWhenClosed = false
            settingsWindow = window
        }
        settingsWindow?.center()
        settingsWindow?.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private func installMenuBarItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        item.button?.image = NSImage(systemSymbolName: "text.bubble", accessibilityDescription: "FluentKey")

        let menu = NSMenu()
        menu.addItem(NSMenuItem(title: "Correct Selection", action: #selector(triggerMenuItem), keyEquivalent: ""))
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Settings…", action: #selector(openSettings), keyEquivalent: ","))
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Quit FluentKey", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        for menuItem in menu.items { menuItem.target = self }
        item.menu = menu
        statusItem = item
    }

    @objc private func triggerMenuItem() {
        coordinator.trigger()
    }
}
```

- [ ] **Step 2: Replace `FluentKeyApp.swift`**

Overwrite `/Users/soomin/Desktop/Github/FluentKey/Sources/App/FluentKeyApp.swift`:
```swift
import SwiftUI

@main
struct FluentKeyApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate

    var body: some Scene {
        Settings {
            EmptyView()
        }
    }
}
```

- [ ] **Step 3: Build**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodegen generate && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
```
Expected: `** BUILD SUCCEEDED **`.

- [ ] **Step 4: Run all tests**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodebuild test -project FluentKey.xcodeproj -scheme FluentKey -destination 'platform=macOS' 2>&1 | tail -10
```
Expected: `** TEST SUCCEEDED **`.

- [ ] **Step 5: Commit**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add Sources/App/AppDelegate.swift Sources/App/FluentKeyApp.swift && git commit -m "feat(app): wire AppDelegate, menu bar, hotkey, and settings window"
```

---

## Task 18: Manual QA pass

**Files:**
- None (verification only)

- [ ] **Step 1: Launch the app**

Run:
```
cd /Users/soomin/Desktop/Github/FluentKey && xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet && open $(xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -showBuildSettings 2>/dev/null | awk '/ BUILT_PRODUCTS_DIR /{print $3}')/FluentKey.app
```
Expected: menu-bar icon (`text.bubble`) appears; system prompts for Accessibility permission.

- [ ] **Step 2: Grant Accessibility**

Grant permission in System Settings → Privacy & Security → Accessibility. Restart the app.

- [ ] **Step 3: Set API key**

Click menu-bar icon → Settings → paste OpenAI API key → click Test. Expected: "API key works."

- [ ] **Step 4: Run the scenario matrix**

For each app in `{Slack, Notion, Safari textarea, Mail.app, VS Code, Terminal, Stickies}`:

- Select an English sentence with a grammar issue (e.g. "I want go home"). Press `⌃⌥C`. Verify panel appears with corrected version. Press `Enter`. Verify selection is replaced. Verify the pasteboard contents you had before the action are restored (e.g. paste with `⌘V` in a throwaway text field).
- Select a Korean sentence ("집에 가고 싶어"). Press `⌃⌥C`. Verify the corrected panel shows a fluent English translation. Press `Enter`. Verify replacement.
- Press `⌃⌥C` with nothing selected. Verify "Select text first" HUD.
- Trigger correction, then press `Esc` when panel appears. Verify source text unchanged and pasteboard restored.
- After a successful replace, press `⌘Z`. Verify undo restores original text in the target app.

- [ ] **Step 5: Record results**

Create `/Users/soomin/Desktop/Github/FluentKey/docs/qa/2026-04-21-v1.md` with rows for each app and each scenario, marking pass/fail. Link issues for any failure.

- [ ] **Step 6: Commit QA record**

```
cd /Users/soomin/Desktop/Github/FluentKey && git add docs/qa && git commit -m "docs(qa): record v1 manual QA results"
```

---

## Post-implementation checklist

- [ ] All XCTest targets green (`xcodebuild test`).
- [ ] App launches as menu-bar only (no Dock icon).
- [ ] Accessibility permission prompt appears on first run.
- [ ] Hotkey triggers correction in at least 5 of the 7 apps on the scenario matrix.
- [ ] Pasteboard is restored after every successful replace or cancel.
- [ ] API key is stored only in Keychain (grep the binary: `strings FluentKey.app/Contents/MacOS/FluentKey | grep -c "sk-"` should be 0).
