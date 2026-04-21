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
