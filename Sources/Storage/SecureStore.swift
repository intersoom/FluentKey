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
