# ai-video-studio（AI 影匠）

> 狀態：**原型**。沒有設定 AI 影片服務時，會在瀏覽器裡把文字做成**動態分鏡影片**（場景動畫、字幕、合成配樂），可以下載；這不是 AI 生成的畫面。尚未接過真的 AI 影片服務，請勿當成可上線服務。
>
> English summary: A Next.js/React prototype for text-to-video. Without an API key it renders a real, downloadable storyboard video in the browser (animated scenes or your own images, captions, synthesized music) using WebCodecs. No AI generation service has been verified yet. Dev/start bind to 127.0.0.1 by default.

快速開始：`npm install && npm run dev`（綁 127.0.0.1:3000）。密鑰放 `.env.local`（範本 `.env.example`），不要 commit。授權 MIT，見 LICENSE；安全注意見 SECURITY.md。

---

一個基於 Next.js 和 React 的現代化 AI 影片生成平台，提供直觀的使用者介面和強大的影片生成功能。

## 在瀏覽器裡製作影片

不需要任何 API key。描述裡的每句話會變成一個場景，依設定的時長分配時間：

- **畫面**：依視覺風格與色彩氛圍畫出動態背景；上傳圖片的話就依序用圖片當背景。鏡頭運動與構圖設定都有作用。
- **聲音**：內建配樂是程式合成的，沒有授權問題；也可以上傳自己的音訊。沒有語音旁白，旁白文字會改當字幕。
- **輸出**：30 fps 的 WebM（VP9／Opus），比例與解析度照設定。
- **影片庫**：存在這個瀏覽器裡，重新整理後還在，可以下載、分享、刪除，或用同一組設定修改後重做。上傳的圖片和音訊不會保存。

需要新版的 Chrome、Edge 或 Firefox。設定 `AI_VIDEO_API_KEY` 與 `AI_VIDEO_API_URL` 後會改呼叫外部服務；服務失敗時會直接顯示錯誤，不會拿範例影片充數。

測試：`node --test "tests/*.test.mjs"`（Node 22.18 以上）。

## 🎬 功能特色

### 核心功能

- **文字轉影片**: 透過詳細的文字描述生成高品質影片
- **多種視覺風格**: 支援卡通、寫實、油畫、水墨、3D 動畫等多種風格
- **智能鏡頭控制**: 提供靜態、平移、推拉、特寫等鏡頭運動選項
- **音效與語音**: 內建背景音樂庫和 AI 語音旁白功能
- **進階編輯**: 影片剪輯、濾鏡效果、音效調整等編輯工具

### 使用者體驗

- **直觀的步驟引導**: 四步驟流程，從輸入到下載一氣呵成
- **即時預覽**: 動態顯示生成進度和預覽效果
- **專案管理**: 完整的影片庫管理系統，支援搜尋和篩選
- **響應式設計**: 完美支援桌面、平板和手機裝置

### 技術特色

- **現代化架構**: 基於 Next.js 14 和 React 18
- **TypeScript**: 完整的類型安全支援
- **Tailwind CSS**: 現代化的 CSS 框架
- **Framer Motion**: 流暢的動畫效果
- **狀態管理**: 使用 Zustand 進行狀態管理

## 🚀 快速開始

### 環境需求

- Node.js 20.9+
- npm 或 yarn

### 安裝步驟

1. **克隆專案**

```bash
git clone <repository-url>
cd ai-filmcrafter
```

2. **安裝依賴**

```bash
npm install
# 或
yarn install
```

3. **啟動開發伺服器**

```bash
npm run dev
# 或
yarn dev
```

4. **開啟瀏覽器**
   訪問 [http://localhost:3000](http://localhost:3000)

## 📁 專案結構

```
ai-filmcrafter/
├── app/                    # Next.js App Router
│   ├── globals.css        # 全局樣式
│   ├── layout.tsx         # 根布局
│   └── page.tsx           # 主頁面
├── components/            # React 組件
│   ├── Header.tsx         # 頁面頭部
│   ├── VideoGenerator.tsx # 影片生成器
│   ├── VideoPreview.tsx   # 影片預覽
│   └── ProjectLibrary.tsx # 專案庫
├── types/                 # TypeScript 類型定義
│   └── video.ts          # 影片相關類型
├── public/               # 靜態資源
├── package.json          # 專案配置
├── tailwind.config.js    # Tailwind 配置
├── tsconfig.json         # TypeScript 配置
└── README.md            # 專案說明
```

## 🎨 設計理念

### 使用者介面設計

- **簡潔明瞭**: 採用清晰的視覺層次和直觀的操作流程
- **一致性**: 統一的設計語言和互動模式
- **可訪問性**: 支援鍵盤導航和螢幕閱讀器
- **響應式**: 適配各種螢幕尺寸和裝置

### 使用者體驗設計

- **步驟引導**: 四步驟流程降低學習門檻
- **即時反饋**: 動態進度顯示和狀態更新
- **錯誤處理**: 友善的錯誤提示和恢復機制
- **效能優化**: 快速載入和流暢的互動體驗

## 🔧 技術架構

### 前端技術棧

- **Next.js 14**: React 框架，支援 SSR 和 App Router
- **React 18**: 使用者介面庫
- **TypeScript**: 類型安全的 JavaScript
- **Tailwind CSS**: 實用優先的 CSS 框架
- **Framer Motion**: 動畫庫
- **Lucide React**: 圖示庫
- **Zustand**: 輕量級狀態管理

### 開發工具

- **ESLint**: 程式碼品質檢查
- **PostCSS**: CSS 後處理器
- **Autoprefixer**: CSS 前綴自動添加

## 📱 功能模組

### 1. 影片生成器 (VideoGenerator)

- 文字描述輸入
- 視覺風格選擇
- 鏡頭運動設定
- 音效和語音配置
- 進階選項設定

### 2. 影片預覽 (VideoPreview)

- 影片播放器
- 編輯工具面板
- 版本管理
- 分享和下載功能

### 3. 專案庫 (ProjectLibrary)

- 專案列表管理
- 搜尋和篩選
- 網格/列表視圖切換
- 批量操作支援

### 4. 頁面頭部 (Header)

- 品牌標識
- 導航選單
- 使用者操作
- 響應式設計

## 🎯 使用流程

### 步驟 1: 輸入描述

- 輸入詳細的影片主題或故事腳本
- 添加關鍵詞和標籤
- 設定基本參數（時長、比例、解析度）

### 步驟 2: 選擇風格

- 選擇視覺風格（卡通、寫實、油畫等）
- 設定色彩氛圍
- 配置鏡頭運動和構圖

### 步驟 3: 音效設定

- 選擇背景音樂類型
- 上傳自訂音訊檔案
- 配置 AI 語音旁白

### 步驟 4: 生成與編輯

- 開始 AI 影片生成
- 預覽生成結果
- 進行後期編輯
- 下載或分享影片

## 🔮 未來規劃

### 短期目標

- [ ] 整合真實的 AI 影片生成 API
- [ ] 添加更多視覺風格和濾鏡效果
- [ ] 實現影片模板系統
- [ ] 添加協作功能

### 中期目標

- [ ] 支援更多影片格式和解析度
- [ ] 實現即時協作編輯
- [ ] 添加社群功能
- [ ] 開發行動應用程式

### 長期目標

- [ ] 支援 3D 影片生成
- [ ] 實現 VR/AR 內容創建
- [ ] 建立影片創作生態系統
- [ ] 國際化支援

## 🤝 貢獻指南

我們歡迎所有形式的貢獻！請查看以下指南：

### 開發環境設置

1. Fork 專案
2. 創建功能分支
3. 提交變更
4. 發起 Pull Request

### 程式碼規範

- 使用 TypeScript
- 遵循 ESLint 規則
- 添加適當的註釋
- 編寫測試案例

### 提交訊息格式

```
feat: 添加新功能
fix: 修復錯誤
docs: 更新文檔
style: 程式碼格式調整
refactor: 重構程式碼
test: 添加測試
chore: 建置工具變更
```

## 📄 授權條款

本專案採用 MIT 授權條款 - 詳見 [LICENSE](LICENSE) 檔案

## 📞 聯絡我們

- 專案維護者: AI 影匠團隊
- 電子郵件: contact@aifilmcrafter.com
- 專案網站: https://aifilmcrafter.com

## 🙏 致謝

感謝所有為這個專案做出貢獻的開發者和設計師！

---

**AI 影匠** - 您的文字，我們的 AI，轉化為令人驚嘆的影片 🎬✨
