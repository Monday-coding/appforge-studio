#!/bin/bash
set -euo pipefail

TARGET="${1:-apk}"  # apk or web

echo "=== AppForge Flutter Build ==="
echo "Target: $TARGET"

# Create project
cd /app/build
flutter create --org com.appforge --project-name appforge_app . 2>&1 | tail -3

# Replace main.dart with user code
cp /app/input/main.dart lib/main.dart

if [ "$TARGET" = "web" ]; then
    echo ">>> Building for Web..."
    flutter build web --release 2>&1
    mkdir -p /app/output
    cp -r build/web/* /app/output/
    echo "=== BUILD SUCCESS: Web output in /app/output/ ==="
else
    echo ">>> Building APK..."
    flutter build apk --release 2>&1
    mkdir -p /app/output
    cp build/app/outputs/flutter-apk/app-release.apk /app/output/app-release.apk
    echo "=== BUILD SUCCESS: APK in /app/output/app-release.apk ==="
fi
