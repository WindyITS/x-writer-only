# X Writer

Turn [x.com](https://x.com) into a quiet, write-only desk.

X Writer is a Manifest V3 extension for Chrome, Brave, Arc, and Edge. It covers the algorithmic feed with a full-bleed lofi workspace, keeps a clean composer front and center, and still lets you open **replies to your posts** and **DMs**. No X API keys. No backend. No tracking.

![X Writer preview](docs/preview.png)

## Features

- Distraction-free overlay on `x.com/home` with a bundled rainy-window wallpaper
- Dark collapsible sidebar: New post, My profile, Replies, Messages, Drafts, and My posts
- Glass composer with live 280-character count, `Cmd/Ctrl+Enter` to post, media attach, emoji, and drafts
- Native posting through X’s own logged-in composer — text, images, and video
- Explore / Trends redirected home so the feed cannot pull you back in
- Replies, DMs, your profile, and post threads stay usable, with a **Back to X Writer** pill
- Toolbar popup: master enable switch, custom wallpaper upload, reset to default
- Recent posts recorded locally and synced from your profile when you visit it

## Privacy

**100% local. Zero servers. Zero tracking. Zero X API keys.**

Drafts, posts, wallpaper choice, and settings stay in `chrome.storage.local` on your machine. X Writer never asks for your password and never talks to a third-party API.

## Install

Repository: [https://github.com/WindyITS/x-writer-only](https://github.com/WindyITS/x-writer-only)

```bash
git clone https://github.com/WindyITS/x-writer-only.git
cd x-writer-only
```

1. Download or clone [https://github.com/WindyITS/x-writer-only](https://github.com/WindyITS/x-writer-only).
2. Open the extensions page:
   - Brave: `brave://extensions`
   - Chrome: `chrome://extensions`
   - Arc: `arc://extensions`
   - Edge: `edge://extensions`
3. Enable **Developer mode**, click **Load unpacked**, and select this folder (the one that contains `manifest.json`).

Open [https://x.com/home](https://x.com/home) while signed in. The X Writer desk should replace the feed.

## How posting works

X Writer does not use the X API. When you press **Post**, it writes into X’s native composer (`tweetTextarea_0`), attaches media through X’s hidden file input, and clicks X’s own Post button. If you are signed out, or X changes that composer, you get a clear error instead of a silent failure.

## Development

No build step is required to load the extension.

```bash
npm test
```

The unit tests cover manifest validation, routing rules, draft storage, and composer helpers.

To regenerate the README preview (optional, needs Playwright + Chromium):

```bash
npm install -D playwright
npx playwright install chromium
npm run preview
```

## Project layout

```
manifest.json          Extension manifest (load this folder unpacked)
assets/wallpaper.jpg   Default full-bleed wallpaper
src/                   Overlay, routing, composer bridge, storage
popup.html             Toolbar popup
icons/                 16 / 48 / 128 icons
tests/                 Node test runner suite
docs/preview.png       UI preview
```

## License

MIT. See [LICENSE](LICENSE).
