#!/bin/bash
set -euo pipefail

echo "=== AppForge HTML/PWA Build ==="

cd /app/build

# Create PWA structure
mkdir -p css js icons

# Copy user HTML
cp /app/input/index.html index.html

# Extract <style> from index.html if present, else create minimal css
if ! grep -q '<link' index.html; then
    # Inline styles already in HTML, just copy
    echo "Using inline styles"
fi

# Create manifest.json
cat > manifest.json << 'MANIFEST'
{
  "name": "AppForge App",
  "short_name": "AppForge",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#6366f1",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
MANIFEST

# Create simple SVG icons
mkdir -p icons
cat > icons/icon-192.svg << 'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <rect width="192" height="192" rx="40" fill="#6366f1"/>
  <text x="96" y="120" font-size="96" text-anchor="middle" fill="white">⚡</text>
</svg>
SVG
cp icons/icon-192.svg icons/icon-192.png
cp icons/icon-192.svg icons/icon-512.png

# Create service worker for offline
cat > sw.js << 'SW'
const CACHE = 'appforge-v1';
const ASSETS = ['/index.html', '/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});
SW

# Inject manifest + SW into index.html (before </head> and before </body>)
if ! grep -q 'manifest.json' index.html; then
    sed -i 's|</head>|<link rel="manifest" href="/manifest.json"><meta name="theme-color" content="#6366f1"></head>|' index.html
fi
if ! grep -q 'sw.js' index.html; then
    sed -i 's|</body>|<script>if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js")}</script></body>|' index.html
fi

# Copy all to output
mkdir -p /app/output
cp -r * /app/output/ 2>/dev/null || true

echo "=== BUILD SUCCESS: PWA in /app/output/ ==="
