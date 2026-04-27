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

# Re-sign with the stable self-signed identity from scripts/setup-signing.sh
# when available. TCC keys Accessibility grants by certificate identity, so a
# stable cert across builds keeps the grant alive. Falls back to whatever
# Xcode produced when the identity isn't installed.
SIGNING_IDENTITY="FluentKey Dev"
if security find-certificate -c "$SIGNING_IDENTITY" "$HOME/Library/Keychains/login.keychain-db" >/dev/null 2>&1; then
  codesign --force --sign "$SIGNING_IDENTITY" --deep "$DEST_APP" >/dev/null 2>&1 \
    && echo "✓ Signed with '$SIGNING_IDENTITY' — Accessibility grant should persist."
else
  echo "⚠︎  No stable signing identity found. Run ./scripts/setup-signing.sh once"
  echo "    to stop having to re-grant Accessibility permission on every rebuild."
fi

open "$DEST_APP"
echo "Launched: $DEST_APP"
