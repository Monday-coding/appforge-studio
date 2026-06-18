# ⚡ AppForge Studio

> 網頁版 Mobile App 開發工作室 — 視覺化拖拽設計 + 多框架程式碼生成

## 🎯 功能特色

### 視覺化 UI Builder
- **18 種元件**：按鈕、文字、標題、圖片、頭像、卡片、輸入框、開關、列表項、導航欄、底部分頁、進度條、徽章等
- **拖拽設計**：從左側元件庫拖拽到中間手機畫布
- **即時預覽**：所見即所得的手機模擬器

### 專業工作室介面
- **深色主題**：專業 IDE 風格設計
- **三種視圖**：編輯模式、預覽模式、程式碼模式
- **多裝置支援**：iPhone 15 Pro / 14 / SE、Pixel 8 Pro、Galaxy S24、iPad Mini
- **直向/橫向**切換
- **縮放控制**：25% ~ 200%

### 屬性編輯
- 即時屬性面板（文字、顏色、尺寸、間距、邊框、圓角等）
- 圖層管理（選取、排序、複製、刪除）
- 主題系統（8 種預設 + 自訂顏色）

### 多框架程式碼生成
- ⚛️ **React Native** (JSX)
- 🐦 **Flutter** (Dart)
- 🌐 **HTML/CSS** (PWA)
- 🍎 **SwiftUI** (Swift)

### 專案管理
- 自動存檔 (localStorage)
- JSON 匯入/匯出
- 多畫面管理
- 復原/重做 (Undo/Redo)
- 鍵盤快捷鍵

## 🚀 使用方法

### 啟動
```bash
cd mobile-app-studio
python3 -m http.server 8888
# 打開 http://localhost:8888
```

### 鍵盤快捷鍵
| 快捷鍵 | 功能 |
|--------|------|
| `Ctrl+Z` | 復原 |
| `Ctrl+Shift+Z` / `Ctrl+Y` | 重做 |
| `Ctrl+D` | 複製選中元件 |
| `Delete` | 刪除選中元件 |
| `Escape` | 取消選取 |

## 📁 專案結構
```
mobile-app-studio/
├── index.html          # 主頁面
├── css/
│   └── studio.css      # 完整樣式系統
├── js/
│   ├── components.js    # 18 種元件定義
│   ├── codegen.js       # 4 框架程式碼生成器
│   └── studio.js        # 主應用邏輯
└── README.md
```

## 🛠 技術棧
- 純 HTML/CSS/JavaScript（無框架依賴）
- 原生 Drag & Drop API
- localStorage 持久化
- 響應式設計
