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
