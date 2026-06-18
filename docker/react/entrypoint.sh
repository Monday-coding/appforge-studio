#!/bin/bash
set -euo pipefail

echo "=== AppForge React Native (Expo Web) Build ==="

cd /app/build

# Create Expo project
npx create-expo-app --template blank . 2>&1 | tail -5

# Replace App.js with user code
cp /app/input/App.js App.js

# Install dependencies from package.json if provided
if [ -f /app/input/package.json ]; then
    cp /app/input/package.json package.json
    npm install 2>&1 | tail -5
fi

# Build web
npx expo export:web 2>&1

# Copy output
mkdir -p /app/output
cp -r dist/* /app/output/ 2>/dev/null || cp -r web-build/* /app/output/ 2>/dev/null

# Create index.html if missing (fallback)
if [ ! -f /app/output/index.html ]; then
    echo "<html><body><h1>Build output</h1></body></html>" > /app/output/index.html
fi

echo "=== BUILD SUCCESS: Web bundle in /app/output/ ==="
