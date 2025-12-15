# FFmpeg Studio

<p align="center">
  <img src="public/icon.png" alt="FFmpeg Studio" width="128" height="128">
</p>

<p align="center">
  <strong>A modern cross-platform desktop application for video/audio processing</strong>
</p>

<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey" alt="Platform">
  <img src="https://img.shields.io/badge/electron-28-blue" alt="Electron">
  <img src="https://img.shields.io/badge/react-18-61dafb" alt="React">
  <img src="https://img.shields.io/badge/typescript-5-3178c6" alt="TypeScript">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
</p>

---

## Features

- **Format Conversion** - Convert between various video/audio formats (MP4, MKV, AVI, MOV, MP3, AAC, etc.)
- **Video Editing** - Trim clips, crop frames, auto-segment, and merge multiple videos
- **Audio Extraction** - Extract audio tracks from video files with format options
- **Watermarking** - Add text or image watermarks with customizable position and opacity
- **Subtitle Processing** - Embed or burn subtitles into videos with style customization
- **Stream Download** - Download M3U8/HLS streaming media
- **Toolbox** - Take screenshots, extract frames, and create GIF animations
- **Multi-language** - English and Chinese interface support

## Screenshots

<!-- Add screenshots here -->

## Installation

### Download Pre-built Binaries

Download the latest release for your platform from the [Releases](https://github.com/user/ffmpeg-studio/releases) page:

- **macOS**: `.dmg` file
- **Windows**: `.exe` installer (NSIS)
- **Linux**: `.AppImage` file

### Build from Source

#### Prerequisites

- Node.js 18+
- npm or yarn

#### Steps

```bash
# Clone the repository
git clone https://github.com/user/ffmpeg-studio.git
cd ffmpeg-studio

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Package for distribution
npm run electron:build
```

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Desktop**: Electron 28
- **Media Processing**: FFmpeg (bundled via ffmpeg-static)
- **State Management**: Zustand
- **Routing**: React Router
- **Build Tool**: Vite

## Project Structure

```
ffmpeg-studio/
├── electron/           # Electron main process
│   ├── main.ts         # Main entry point
│   ├── preload.ts      # Preload script for IPC
│   └── ffmpeg/         # FFmpeg wrapper
├── src/                # React frontend
│   ├── components/     # Reusable UI components
│   ├── pages/          # Page components
│   ├── stores/         # Zustand stores
│   ├── hooks/          # Custom React hooks
│   ├── locales/        # i18n translations
│   └── types/          # TypeScript definitions
├── public/             # Static assets
└── dist/               # Build output
```

## Usage

### Format Conversion

1. Open the **Convert** page
2. Drag and drop or select video/audio files
3. Choose output format and quality settings
4. Click "Start Conversion"

### Video Editing

1. Open the **Edit** page
2. Select a mode: Trim, Crop, Auto-Segment, or Merge
3. Adjust settings using the timeline or controls
4. Export the processed video

### Watermarking

1. Open the **Watermark** page
2. Select a video file
3. Choose text or image watermark
4. Customize position, size, and opacity
5. Apply the watermark

### Stream Download

1. Open the **Stream** page
2. Paste M3U8/HLS URL
3. Choose output location
4. Start download

## Development

```bash
# Start development server
npm run dev

# Type checking
npx tsc --noEmit

# Build frontend
npm run build

# Package application
npm run electron:build
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [FFmpeg](https://ffmpeg.org/) - The powerful multimedia framework
- [Electron](https://www.electronjs.org/) - Cross-platform desktop apps
- [React](https://react.dev/) - UI library
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Lucide Icons](https://lucide.dev/) - Beautiful icons
