#!/bin/bash
# Build FluentKey, install to ~/Applications/FluentKey.app (stable path so
# Accessibility permission persists across rebuilds), and relaunch.
set -e
cd "$(dirname "$0")"

xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Release build -quiet

BUILT_DIR=$(xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Release -showBuildSettings 2>/dev/null | grep -m1 " BUILT_PRODUCTS_DIR = " | sed 's/.*= //')
SRC_APP="$BUILT_DIR/FluentKey.app"
DEST_DIR="$HOME/Applications"
DEST_APP="$DEST_DIR/FluentKey.app"

mkdir -p "$DEST_DIR"
pkill -x FluentKey 2>/dev/null || true
sleep 0.3
rm -rf "$DEST_APP"
cp -R "$SRC_APP" "$DEST_APP"

# Preserve Xcode's original signature — re-signing with ad-hoc changes the
# CDHash, which invalidates TCC entries (Accessibility grants) on every
# rebuild. Trust Xcode's signing as-is.

open "$DEST_APP"
echo "Launched: $DEST_APP"
