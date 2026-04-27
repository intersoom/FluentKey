import Foundation

struct SelectionInfo: Equatable {
    let text: String
    /// Screen rect of the selection in Cocoa coordinates (origin bottom-left).
    /// `nil` when the frontmost app does not expose bounds via Accessibility.
    let rect: CGRect?
}
