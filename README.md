<div align="center">

<img src="icons/icon128.png" width="100" alt="LeetCode GTA Overlay Icon"/>

# 🎮 LeetCode GTA Overlay

### *Feel like CJ every time you solve a problem*

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-orange?style=for-the-badge)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)
[![LeetCode](https://img.shields.io/badge/Works%20On-LeetCode-FFA116?style=for-the-badge&logo=leetcode&logoColor=white)](https://leetcode.com)

<br/>

> A Chrome extension that shows a **GTA San Andreas–style** full-screen overlay with authentic sound effects every time you submit a solution on LeetCode.

</div>

---

## 🎬 Preview

| ✅ Accepted | ❌ Wrong Answer |
|:---:|:---:|
| ![Mission Passed](images/mission_passed.png) | ![Mission Failed](images/mission_failed.png) |
| *Gold overlay + triumphant audio* | *Wasted screen shake + fail audio* |

---

## ✨ Features

- 🏆 **MISSION PASSED** overlay with authentic GTA "mission passed" audio on `Accepted`
- 💀 **MISSION FAILED / Wasted** overlay with screen shake + fail audio on any wrong submission
- 🎵 **Real GTA San Andreas sound effects** bundled in the extension
- 🖼️ **Pixel-accurate GTA images** — the actual in-game screens
- ⚙️ **Settings popup** — toggle overlay/sound on-off, choose 3s / 5s / 7s display duration
- 🔬 **Preview buttons** — test both overlays without submitting anything
- 🔄 **SPA-aware** — works across LeetCode's dynamic single-page navigation
- 🪶 **Lightweight** — pure CSS + vanilla JS, zero dependencies, ~450KB total

---

## 📁 Project Structure

```
leetcodeoverlay/
├── manifest.json          # Chrome MV3 manifest
├── content.js             # Core: MutationObserver + overlay + audio engine
├── content.css            # Animations & overlay styles
├── background.js          # Service worker (default settings init)
├── popup.html             # Settings popup UI
├── popup.css              # Popup dark-theme styles
├── popup.js               # Popup logic & settings persistence
│
├── images/
│   ├── mission_passed.png # GTA "mission passed!" image
│   └── mission_failed.png # GTA "wasted / mission failed!" image
│
├── audio/
│   ├── mission_passed.mp3 # GTA mission passed sound effect
│   └── mission_failed.mp3 # GTA mission failed sound effect
│
├── fonts/
│   ├── pricedown.woff     # Pricedown — the iconic GTA font
│   └── wasted_gothic.woff2# UnifrakturMaguntia — Gothic font for "Wasted"
│
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🚀 Installation (Developer Mode)

> No Web Store listing yet — install manually in seconds.

1. **Download** this repository (Code → Download ZIP) or clone it:
   ```bash
   git clone https://github.com/Inzaghii17/leetcode-gta-overlay.git
   ```

2. Open Chrome and navigate to:
   ```
   chrome://extensions
   ```

3. Toggle **Developer Mode** on (top-right corner)

4. Click **"Load unpacked"** and select the `leetcodeoverlay/` folder

5. The GTA star icon appears in your toolbar — you're done! 🎮

---

## 🧪 Testing Without Submitting

1. Navigate to any LeetCode problem, e.g. [Two Sum](https://leetcode.com/problems/two-sum/)
2. Click the **🎮 GTA star icon** in the Chrome toolbar
3. Hit **✅ MISSION PASSED** or **❌ MISSION FAILED** to preview the overlays

---

## ⚙️ Settings

Click the extension icon on any LeetCode problem page to access settings:

| Setting | Description | Default |
|---|---|---|
| **Overlay Animation** | Toggle the full-screen overlay on/off | ✅ On |
| **Sound Effects** | Enable or mute audio playback | ✅ On |
| **Display Duration** | How long overlay stays on screen | 5 seconds |

Settings are persisted automatically across browser sessions.

---

## 🔧 How It Works

### Detection
The extension uses a `MutationObserver` watching `document.body` on every LeetCode problem page. When you hit Submit, LeetCode updates the DOM with the result. The observer scans newly added text nodes for these keywords:

| Result | Triggers |
|---|---|
| ✅ **MISSION PASSED** | `Accepted` |
| ❌ **MISSION FAILED** | `Wrong Answer`, `Time Limit Exceeded`, `Runtime Error`, `Memory Limit Exceeded`, `Compile Error`, `Output Limit Exceeded` |

A **7-second cooldown** prevents the overlay from double-triggering on the same submission.

### Architecture

```
DetectionEngine   →  MutationObserver on document.body
                      Keyword scan on new DOM nodes (≤50 chars)
                      7s cooldown between triggers

OverlayManager    →  Injects <img> + dark backdrop into DOM
                      CSS squish-stretch entrance animation
                      Screen shake (failure only)
                      Auto-dismiss + fade-out

AudioManager      →  Preloads MP3s via chrome.runtime.getURL()
                      Plays on result detection
```

### SPA Navigation
LeetCode is a React single-page app. The extension patches `history.pushState` and listens to `popstate` to re-initialize the `MutationObserver` on every problem navigation.

---

## 📦 Building the Chrome Web Store ZIP

```bash
cd ..
zip -r leetcodeoverlay.zip leetcodeoverlay/ --exclude "*.DS_Store" --exclude "*.git*"
```

Upload `leetcodeoverlay.zip` to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/).

> 💡 One-time **$5** developer registration fee required.

---

## 🛠️ Customization

| What to change | Where |
|---|---|
| Trigger keywords | `SUCCESS_KEYWORDS` / `FAILURE_KEYWORDS` in `content.js` |
| Default display duration | `displayDuration` in `background.js` |
| Overlay images | Replace `images/mission_passed.png` & `images/mission_failed.png` |
| Sound effects | Replace `audio/mission_passed.mp3` & `audio/mission_failed.mp3` |
| Add more platforms | Add entries to `"matches"` in `manifest.json` |

---

## 📜 License

MIT — free for personal use.

> The Pricedown font and GTA assets are the intellectual property of Rockstar Games. This project is a fan-made tool for personal, non-commercial use only.

---

<div align="center">

**Made with 🎮 by [Inzaghii17](https://github.com/Inzaghii17)**

*For every grinder who deserves to hear that tune when they finally crack a Hard problem.*

</div>
