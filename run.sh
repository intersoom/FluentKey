#!/bin/bash
set -e
cd "$(dirname "$0")"
xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -configuration Debug build -quiet
BUILT_DIR=$(xcodebuild -project FluentKey.xcodeproj -scheme FluentKey -showBuildSettings 2>/dev/null | grep -m1 " BUILT_PRODUCTS_DIR = " | sed 's/.*= //')
# Kill any running instance before relaunching so changes take effect.
pkill -x FluentKey 2>/dev/null || true
open "$BUILT_DIR/FluentKey.app"
echo "Launched: $BUILT_DIR/FluentKey.app"
