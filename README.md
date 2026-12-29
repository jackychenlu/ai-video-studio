<div align="center">

<h1>ai-video-studio（AI 影匠）🎬</h1>

<p align="center">
  <img src="https://img.shields.io/badge/%E7%8B%80%E6%85%8B-%E5%8E%9F%E5%9E%8B-d97706?style=for-the-badge" alt="狀態: 原型">
  <img src="https://img.shields.io/badge/next.js-16-000000?style=for-the-badge" alt="next.js: 16">
  <img src="https://img.shields.io/badge/react-19-087ea4?style=for-the-badge" alt="react: 19">
  <img src="https://img.shields.io/badge/node-20.9%2B-339933?style=for-the-badge" alt="node: 20.9+">
  <img src="https://img.shields.io/badge/%E6%8E%88%E6%AC%8A-MIT-30363d?style=for-the-badge" alt="授權: MIT">
</p>

打幾句話，在瀏覽器裡做成<b>有畫面、字幕和配樂</b>的分鏡影片，可以下載。

<br>

![做好的 30 秒影片：上方是播放器，下面可以修改後重做、分享和下載，右邊是影片庫](docs/images/result.png)

</div>

> [!IMPORTANT]
> **這是原型。** 沒有設定 AI 影片服務時，做出來的是**動態分鏡影片**（場景動畫、字幕、合成配樂），不是 AI 生成的畫面。還沒有接過真的 AI 影片服務，請勿當成可上線的服務。

> English summary: A Next.js/React prototype for text-to-video. Without an API key it renders a real, downloadable storyboard video in the browser (animated scenes or your own images, captions, synthesized music) using WebCodecs. No AI generation service has been verified yet. Dev/start bind to 127.0.0.1 by default.

## 功能特色 🎯

- [x] **文字變影片**：描述裡的每句話會變成一個場景，依設定的時長分配時間
- [x] **不需要 API key**，影片直接在你的瀏覽器裡做
- [x] **畫面**：7 種視覺風格、5 種色彩氛圍、7 種鏡頭運動；也可以用自己的圖片當背景
- [x] **聲音**：5 種程式合成的配樂，或上傳自己的音訊
- [x] **尺寸**：16:9、9:16、1:1，1080p 或 2K
- [x] **影片庫**：存在這個瀏覽器裡，可以搜尋、下載、分享、刪除，或用同一組設定修改後重做

還沒做到的：

- [ ] 接上真的 AI 影片服務
- [ ] 語音旁白（現在旁白文字會變成字幕）
- [ ] 剪輯和濾鏡
- [ ] 選單上的「範例作品」「使用教學」「價格方案」「設定」「登入」，目前按了沒有作用

## 畫面 📺

**1. 寫下影片內容**，每句話會變成一個場景：

![第一步：輸入描述，下方是時長、比例、解析度和品質](docs/images/describe.png)

**2. 選風格**，再按「開始生成」：

![視覺風格分頁：可以選寫實、卡通等風格和色彩氛圍，下面有提示詞範例](docs/images/style.png)

第一張圖就是這段文字做出來的結果：30 秒、1080p、10.8 MB。

## 環境需求 📦

| 需要 | 用途 |
| :-- | :-- |
| Node.js 20.9 以上 | 執行網站。跑測試要 22.18 以上 |
| 新版的 Chrome、Edge 或 Firefox | 製作影片（需要 WebCodecs） |
| AI 影片服務的 key | 不一定要，也還沒有驗證過 |

## 快速開始 🚀

```bash
git clone https://github.com/jackychenlu/ai-video-studio.git
cd ai-video-studio
npm install
npm run dev
```

打開 <http://localhost:3000>。網站只綁在 `127.0.0.1`，同一個網路裡的其他電腦連不到。

## 運作方式 🧭

```mermaid
flowchart TD
    T["你的文字"] --> K{"有設定<br>AI_VIDEO_API_KEY？"}
    K -->|"沒有"| S["拆成場景<br>每句話一個"]
    S --> D["畫出每一格<br>風格、鏡頭、字幕"]
    I["你的圖片"] -.-> D
    M["合成配樂<br>或你的音訊"] --> E["瀏覽器編碼<br>VP9、Opus"]
    D --> E
    E --> W["WebM，30 fps"]
    K -->|"有"| X["外部服務<br>還沒驗證過"]
    X --> W2["服務回傳的影片"]
    W --> L["影片庫<br>存在瀏覽器裡"]
    W2 --> L
```

- **畫面**：依視覺風格與色彩氛圍畫出動態背景；上傳圖片的話就依序用圖片當背景。鏡頭運動與構圖設定都有作用。
- **聲音**：內建配樂是程式合成的，沒有授權問題；也可以上傳自己的音訊。沒有語音旁白，旁白文字會改當字幕。
- **輸出**：30 fps 的 WebM（VP9／Opus），比例與解析度照設定。
- **影片庫**：存在這個瀏覽器裡，重新整理後還在，可以下載、分享、刪除，或用同一組設定修改後重做。上傳的圖片和音訊不會保存。

設定 `AI_VIDEO_API_KEY` 與 `AI_VIDEO_API_URL` 後會改呼叫外部服務；服務失敗時會直接顯示錯誤，不會拿範例影片充數。

## 接外部服務 🔌

```bash
cp env.example .env.local    # 不要 commit .env.local
```

| 變數 | 用途 |
| :-- | :-- |
| `AI_VIDEO_API_KEY` | 填了之後改呼叫外部影片服務 |
| `AI_VIDEO_API_URL` | 服務的網址，請和 key 一起填 |
| `TTS_API_KEY`、`TTS_API_URL` | 語音服務的 key 和網址，給 `/api/tts` 用。目前的畫面還不會呼叫它 |

這條路徑還沒有拿真的服務試過。金鑰的注意事項在 [SECURITY.md](SECURITY.md)。

## 專案結構 📁

```
ai-video-studio/
├── app/            # 頁面和 API
├── components/     # 頁首、影片生成器、預覽、影片庫
├── lib/            # 拆場景、畫面、配樂、編碼、存檔
├── store/          # 狀態管理（Zustand）
├── tests/          # 拆場景和 WebM 的測試
└── types/          # TypeScript 型別
```

用到 Next.js 16、React 19、TypeScript、Tailwind CSS、Framer Motion 和 Zustand。

## 常見問題 🤔

### ❓ 畫面怎麼不像 AI 生成的？

因為它不是。沒有接外部服務時，背景是程式照風格畫出來的，也可以上傳自己的圖片。

### ❓ 重新整理後，圖片和音訊不見了

影片會留在影片庫裡，但上傳的圖片和音訊不會保存，重做時要再選一次。

### ❓ 換一台電腦就看不到影片

影片存在做的那個瀏覽器裡，沒有上傳到任何地方。請先下載。

## 開發 🛠️

```bash
npm run lint
npm run build
node --test "tests/*.test.mjs"
```

參與開發請看 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 授權 📝

MIT，見 [LICENSE](LICENSE)。
