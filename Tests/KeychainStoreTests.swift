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
