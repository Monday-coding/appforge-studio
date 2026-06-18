# AppForge macOS Build Agent 設定指南

讓 AppForge Studio 支援 SwiftUI → Xcode 遠端構建 .app / .ipa。

## 需求

- 一台 macOS 機器（Mac Mini / Mac Studio / MacBook 等）
- 已安裝 Xcode 15+ (含 Command Line Tools)
- Python 3.9+
- 網路可存取 AppForge Backend

## 設定步驟

### 1. 在 Mac 上安裝 Agent

```bash
# 複製 agent.py 到你的 Mac
scp docker/macos/agent.py your-mac:~/appforge-agent/

# SSH 到 Mac
ssh your-mac

# 安裝依賴
cd ~/appforge-agent
pip3 install fastapi uvicorn

# 啟動 Agent
python3 agent.py --port 5060
```

### 2. 配置 Backend

在 AppForge Backend 設定環境變數指向 Mac Agent：

```bash
# 方法一：Docker Compose
export MACOS_AGENT_URL=http://<你的Mac-IP>:5060
docker compose up -d --build backend

# 方法二：直接執行
MACOS_AGENT_URL=http://192.168.1.50:5060 \
  uvicorn main:app --port 5050
```

### 3. 確認連線

```bash
# 從 Backend 所在機器測試
curl http://<Mac-IP>:5060/api/health

# 預期回應：
{
  "status": "ok",
  "os": "macOS",
  "xcode": "Xcode 15.4",
  "simulators": true,
  "swift": "Apple Swift version 5.10"
}
```

## 構建產物

| Target | 產出 | 說明 |
|--------|------|------|
| `app` | `.app` | Simulator build（不需簽名） |
| `ipa` | `.ipa` | Device build（需 Apple Developer Team ID） |

### IPA 簽名（可選）

```bash
# Mac Agent 需要設定環境變數
export TEAM_ID=YOUR_APPLE_TEAM_ID
export KEYCHAIN_ID=login  # 或你的 keychain 名稱

python3 agent.py --port 5060
```

## 防火牆注意

確保 Mac 的 port 5060 對 Backend 機器開放：

```bash
# macOS 防火牆（如有）
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add /usr/local/bin/python3
```

## 安全建議

- 使用 VPN 或限制 IP 存取 Mac Agent
- Agent 目前無認證，僅建議在內網使用
- 若需公開，建議加 nginx reverse proxy + Basic Auth
