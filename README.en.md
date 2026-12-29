<div align="center">

<h1>ai-video-studio (AI 影匠) 🎬</h1>

<p align="center">
  <img src="https://img.shields.io/badge/status-prototype-d97706?style=for-the-badge" alt="status: prototype">
  <img src="https://img.shields.io/badge/next.js-16-000000?style=for-the-badge" alt="next.js: 16">
  <img src="https://img.shields.io/badge/react-19-087ea4?style=for-the-badge" alt="react: 19">
  <img src="https://img.shields.io/badge/node-20.9%2B-339933?style=for-the-badge" alt="node: 20.9+">
  <img src="https://img.shields.io/badge/license-MIT-30363d?style=for-the-badge" alt="license: MIT">
</p>

<h3>English | <a href="README.md">繁體中文</a></h3>

Type a few sentences and your browser turns them into a storyboard video with <b>pictures, captions and music</b> that you can download.

<br>

![A finished 30-second video: the player at the top, buttons to edit and redo, share and download below it, and the video library on the right](docs/images/result.png)

<i>The interface is in Traditional Chinese. 修改後重做 is "edit and redo", 分享 is "share" and 下載 is "download".</i>

</div>

> [!IMPORTANT]
> **This is a prototype.** With no AI video service set up, it makes an **animated storyboard** (scene animations, captions and synthesized music), not AI-generated footage. It has never been connected to a real AI video service, so please don't treat it as ready for production.

## Features 🎯

- [x] **Text to video**: each sentence of your description becomes a scene, and the scenes share the length you set. When there are few sentences for the length, commas start new scenes too; when there are too many, short ones are joined
- [x] **No API key needed**. The video is made right in your browser
- [x] **Pictures**: 7 visual styles, 5 colour moods and 7 camera movements, or your own images as backgrounds
- [x] **Sound**: 5 synthesized soundtracks, or your own audio
- [x] **Sizes**: 16:9, 9:16 and 1:1, in 1080p or 2K
- [x] **Video library**: kept in this browser, where you can search, download, share, delete, or edit and redo with the same settings

Not done yet:

- [ ] Connecting to a real AI video service
- [ ] Spoken narration (for now, narration text becomes captions)
- [ ] Editing and filters
- [ ] The menu items 範例作品 (Examples), 使用教學 (Tutorials), 價格方案 (Pricing), 設定 (Settings) and 登入 (Sign in), which do nothing yet

## Screens 📺

**1. Describe your video.** Each sentence becomes a scene:

![Step one: type a description, then set the length, aspect ratio, resolution and quality below it](docs/images/describe.png)

**2. Choose a style** on the 視覺風格 (Visual style) tab, then press 開始生成 (Generate):

![The visual style tab: choose a style such as realistic or cartoon and a colour mood, with example prompts below](docs/images/style.png)

The first picture on this page is what came out of this text: 30 seconds, 1080p, 10.8 MB.

<details>
<summary>What the other labels mean</summary>

| Label | English |
| :-- | :-- |
| 影片內容描述 | Video description |
| 關鍵詞或標籤（選填） | Keywords or tags (optional) |
| 基本設定 | Basic settings: length, aspect ratio, resolution, quality |
| 視覺風格 | Visual style and colour mood |
| 鏡頭設定 | Camera movement and framing |
| 音效語音 | Music and narration |
| 進階選項 | Advanced options |
| 我的影片庫 | My video library |

</details>

## Requirements 📦

| You need | What for |
| :-- | :-- |
| Node.js 20.9 or later | Running the site. The tests need 22.18 or later |
| A recent Chrome, Edge or Firefox | Making the video (needs WebCodecs) |
| A key for an AI video service | Optional, and not tested yet |

## Quick start 🚀

```bash
git clone https://github.com/jackychenlu/ai-video-studio.git
cd ai-video-studio
npm install
npm run dev
```

Open <http://localhost:3000>. The site only listens on `127.0.0.1`, so other computers on your network can't reach it.

## How it works 🧭

```mermaid
flowchart TD
    T["Your text"] --> K{"Is AI_VIDEO_API_KEY<br>set?"}
    K -->|"No"| S["Split into scenes<br>one per sentence"]
    S --> D["Draw every frame<br>style, camera, captions"]
    I["Your images"] -.-> D
    M["Synthesized music<br>or your audio"] --> E["Encode in the browser<br>VP9, Opus"]
    D --> E
    E --> W["WebM, 30 fps"]
    K -->|"Yes"| X["External service<br>not tested yet"]
    X --> W2["The video it returns"]
    W --> L["Video library<br>kept in the browser"]
    W2 --> L
```

- **Pictures**: animated backgrounds are drawn from the visual style and colour mood. If you upload images, they are used as backgrounds in order. The camera movement and framing settings both take effect.
- **Sound**: the built-in music is synthesized by the program, so there are no licensing issues. You can also upload your own audio. There is no spoken narration, and narration text becomes captions.
- **Output**: a 30 fps WebM (VP9 / Opus) in the aspect ratio and resolution you set.
- **Video library**: kept in this browser and still there after a refresh. You can download, share, delete, or edit and redo with the same settings. Uploaded images and audio are not saved.

Once `AI_VIDEO_API_KEY` and `AI_VIDEO_API_URL` are set, the external service is called instead. If the service fails, you see the error. It never passes off a sample video as the result.

## Connecting an external service 🔌

```bash
cp env.example .env.local    # don't commit .env.local
```

| Variable | What for |
| :-- | :-- |
| `AI_VIDEO_API_KEY` | Once set, the external video service is called |
| `AI_VIDEO_API_URL` | The address of the service. Set it together with the key |
| `TTS_API_KEY`, `TTS_API_URL` | Key and address of a speech service, used by `/api/tts`. The interface doesn't call it yet |

This path has never been tried with a real service. For notes on keys, see [SECURITY.md](SECURITY.md) (mostly Chinese).

## Project layout 📁

```
ai-video-studio/
├── app/            # Pages and API
├── components/     # Header, video generator, preview, video library
├── lib/            # Scene splitting, drawing, music, encoding, saving
├── store/          # State (Zustand)
├── tests/          # Tests for scene splitting and WebM
└── types/          # TypeScript types
```

Built with Next.js 16, React 19, TypeScript, Tailwind CSS, Framer Motion and Zustand.

## FAQ 🤔

### ❓ Why don't the pictures look AI-generated?

Because they aren't. Without an external service, the program draws the backgrounds from the style you chose. You can also upload your own images.

### ❓ My images and audio were gone after a refresh

Videos stay in the library, but uploaded images and audio are not saved. Choose them again when you redo a video.

### ❓ I can't see my videos on another computer

They are kept in the browser that made them and aren't uploaded anywhere. Download them first.

## Development 🛠️

```bash
npm run lint
npm run build
node --test "tests/*.test.mjs"
```

To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md) (mostly Chinese).

## License 📝

MIT, see [LICENSE](LICENSE).
