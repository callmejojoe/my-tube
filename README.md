<div align="center">

# 📺 My-Tube

**A desktop YouTube video and audio downloader built with Electron, React and yt-dlp.**

[![Electron](https://img.shields.io/badge/Electron-42.0.1-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![yt-dlp](https://img.shields.io/badge/Engine-yt--dlp-red?style=for-the-badge&logo=youtube&logoColor=white)](https://github.com/yt-dlp/yt-dlp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

[About](#about) • [Tech Stack](#tech-stack) • [Installation](#installation) • [Platform Support](#platform-support) • [Architecture](#architecture)

</div>

---

## About

Paste a YouTube video or playlist link, pick a format and download. My-Tube runs yt-dlp in the background, so you don't need the command line.

- **Video** up to the best available quality, or capped at 1080p, 720p or 480p (playlists: 1080p or 720p).
- **Audio** as M4A or MP3, or the best original audio stream for single videos.
- **Playlists** download up to 3 items at once, dropping to 1 on slow connections (under 1 MiB/s).
- **Queue and History** pages show live progress and keep a record of finished and failed downloads.
- **Self-contained tools**: on first launch the app can download its own yt-dlp, ffmpeg, ffprobe and Deno (about 150 MB).
- **Themes**: Classic and Neumorphism.

Files are saved to `Downloads/Mytube/video` and `Downloads/Mytube/audio` in your home folder. Playlists get their own subfolder.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Desktop shell | Electron 42 |
| UI | React 19 with Context for state |
| Styling | CSS Modules, one per theme |
| Build tool | Vite 5 |
| Packaging | Electron Forge (Squirrel, ZIP, deb, rpm) |
| Download engine | yt-dlp |
| Media processing | FFmpeg and ffprobe |
| JavaScript runtime for yt-dlp | Deno |
| Archive unpacking | fflate |

---

## Installation

### Prerequisites

- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) **24 LTS**. With Node 26, `npm run package` and `npm run make` stop silently and produce nothing.

### Run from source

```bash
git clone https://github.com/callmejojoe/my-tube.git
cd my-tube
npm install
npm start
```

On first launch, click **Download** to fetch the app's tools, or **Skip** to do it later in Settings.

### Build

```bash
npm run package   # runnable app in out/
npm run make      # installers in out/make/
```

Build each OS on that OS. On Arch, `npm run make` builds deb and rpm packages and needs:

```bash
sudo pacman -S --needed dpkg fakeroot rpm-tools
```

There is no Arch package yet, so on Arch use `npm run package` and run `out/my-tube-linux-x64/my-tube`.

### Using your own tools (optional)

In **Settings → Tool source** you can switch from **App tools** to **System tools**. System mode uses what is installed on your computer:

```bash
sudo pacman -S yt-dlp ffmpeg deno
```

If yt-dlp is missing in System mode, the app tries to install it with `pip`. If the chosen source can't be used, the app falls back to the other one and tells you.

---

## Platform Support

Only **Arch-based Linux** has been tested. Everything else is what the code and build config are set up for, and nobody has run it yet.

| OS | CPU | Status | App tools | System tools | Build output |
| --- | --- | --- | --- | --- | --- |
| Arch Linux and derivatives | x86_64 | ✅ Tested | Yes | Yes | Packaged folder |
| Debian, Ubuntu | x86_64 | 🟡 Untested | Yes | Yes | `.deb` |
| Fedora, openSUSE | x86_64 | 🟡 Untested | Yes | Yes | `.rpm` |
| Windows | x64 | 🟡 Untested | Yes | Yes | Squirrel installer |
| macOS (Apple Silicon) | arm64 | 🟡 Untested | Yes | Yes | `.zip` |
| macOS (Intel) | x86_64 | 🟡 Untested | Yes | Yes | `.zip` |
| Linux on ARM | arm64 | 🟠 Untested, limited | No | Yes | Build it yourself |
| Windows on ARM | arm64 | 🟠 Untested, limited | No | Yes | Build it yourself |

Builds are unsigned, so Windows SmartScreen and macOS Gatekeeper will warn on first open.

---

## Architecture

My-Tube is split into a React UI (renderer process) and a Node.js backend (main process). They only talk through the preload bridge.

```mermaid
flowchart TD
    subgraph Renderer["Renderer process (React)"]
        UI["Home · Queue · History · Settings"]
        State["AppContext + useTools"]
        UI <--> State
    end

    Bridge["preload.js<br/>window.electronAPI"]

    subgraph Main["Main process (Node.js)"]
        DL["downloader.js<br/>fetch info, run downloads"]
        TM["tools.js<br/>find, install, update tools"]
        DL -->|which yt-dlp to run| TM
    end

    State <-->|IPC| Bridge
    Bridge <-->|IPC| DL
    Bridge <-->|IPC| TM
    DL -->|spawns| YT["yt-dlp"]
    YT --> FF["FFmpeg / ffprobe"]
    YT --> Deno["Deno"]
    TM -->|downloads and verifies| Net["GitHub releases"]
    YT --> Files["Downloads/Mytube"]
```

### Fetching a link

1. The UI sends the URL through `fetchInfo`.
2. `downloader.js` asks `tools.js` which yt-dlp to use.
3. It runs `yt-dlp -J --flat-playlist` and reads the JSON.
4. The UI shows a video card or a playlist card with the format choices.

### Downloading

1. The UI calls `startDownload` with the URL, format and job ID.
2. `downloader.js` spawns yt-dlp. A playlist gets one process per item.
3. Output lines are parsed for progress and sent back as `download-progress` events.
4. `AppContext` updates the Queue, then moves finished or failed jobs to History (saved in `localStorage`).

### Managing tools

- **App source**: tools live in the `bin` folder inside the app's user data directory (`~/.config/my-tube/bin` on Linux).
- **Verification**: every download is checked against a SHA-256 hash before use. FFmpeg, ffprobe and Deno are pinned versions. yt-dlp is the latest release and can be updated from Settings.
- **System source**: tools are found on your `PATH`, with `python -m yt_dlp` as a second option for yt-dlp.

### Project layout

```text
src/
├── main.js              # Creates the window
├── preload.js           # IPC bridge
├── downloader.js        # Info fetching and downloads
├── tools.js             # Tool discovery, install and update
├── renderer.jsx         # React entry point
├── App.jsx              # Page layout and navigation
├── components/          # Pages, cards and tool setup UI
├── context/             # AppContext and useTools
└── themes/              # Theme manager and CSS modules
forge.config.js          # Packaging configuration
vite.*.config.mjs        # Vite builds for main, preload and renderer
```

---

## License

MIT, as declared in [package.json](package.json).
