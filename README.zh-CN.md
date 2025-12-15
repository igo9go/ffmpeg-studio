# FFmpeg Studio

<p align="center">
  <img src="public/icon.png" alt="FFmpeg Studio" width="128" height="128">
</p>

<p align="center">
  <strong>一个现代化的跨平台桌面视频/音频处理应用</strong>
</p>

<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/平台-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey" alt="Platform">
  <img src="https://img.shields.io/badge/electron-28-blue" alt="Electron">
  <img src="https://img.shields.io/badge/react-18-61dafb" alt="React">
  <img src="https://img.shields.io/badge/typescript-5-3178c6" alt="TypeScript">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
</p>

---

## 功能特性

- **格式转换** - 支持多种视频/音频格式互转（MP4、MKV、AVI、MOV、MP3、AAC 等）
- **视频剪辑** - 裁剪片段、画面裁剪、自动分段、合并视频
- **音频提取** - 从视频中提取音频，支持多种输出格式
- **水印添加** - 支持文字和图片水印，可自定义位置和透明度
- **字幕处理** - 嵌入或烧录字幕，支持样式自定义
- **流媒体下载** - 下载 M3U8/HLS 流媒体视频
- **工具箱** - 视频截图、帧提取、GIF 动图制作
- **多语言** - 支持中文和英文界面

## 截图预览

<!-- 在此添加截图 -->

## 安装

### 下载安装包

从 [Releases](https://github.com/user/ffmpeg-studio/releases) 页面下载适合您系统的安装包：

- **macOS**: `.dmg` 文件
- **Windows**: `.exe` 安装程序 (NSIS)
- **Linux**: `.AppImage` 文件

### 从源码构建

#### 前置要求

- Node.js 18+
- npm 或 yarn

#### 步骤

```bash
# 克隆仓库
git clone https://github.com/user/ffmpeg-studio.git
cd ffmpeg-studio

# 安装依赖（如果 Electron 下载慢，可设置镜像）
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm install

# 开发模式运行
npm run dev

# 构建生产版本
npm run build

# 打包应用
npm run electron:build
```

## 技术栈

- **前端**: React 18, TypeScript, Tailwind CSS
- **桌面**: Electron 28
- **媒体处理**: FFmpeg（通过 ffmpeg-static 内置）
- **状态管理**: Zustand
- **路由**: React Router
- **构建工具**: Vite

## 项目结构

```
ffmpeg-studio/
├── electron/           # Electron 主进程
│   ├── main.ts         # 主进程入口
│   ├── preload.ts      # 预加载脚本（IPC 通信）
│   └── ffmpeg/         # FFmpeg 封装
├── src/                # React 前端
│   ├── components/     # 可复用 UI 组件
│   ├── pages/          # 页面组件
│   ├── stores/         # Zustand 状态管理
│   ├── hooks/          # 自定义 React Hooks
│   ├── locales/        # 国际化翻译
│   └── types/          # TypeScript 类型定义
├── public/             # 静态资源
└── dist/               # 构建输出
```

## 使用说明

### 格式转换

1. 打开 **格式转换** 页面
2. 拖放或选择视频/音频文件
3. 选择输出格式和质量设置
4. 点击「开始转换」

### 视频剪辑

1. 打开 **视频剪辑** 页面
2. 选择模式：裁剪片段、画面裁剪、自动分段或合并视频
3. 使用时间轴或控件调整设置
4. 导出处理后的视频

### 添加水印

1. 打开 **水印** 页面
2. 选择视频文件
3. 选择文字或图片水印
4. 自定义位置、大小和透明度
5. 应用水印

### 流媒体下载

1. 打开 **流媒体** 页面
2. 粘贴 M3U8/HLS 地址
3. 选择保存位置
4. 开始下载

## 开发

```bash
# 启动开发服务器
npm run dev

# 类型检查
npx tsc --noEmit

# 构建前端
npm run build

# 打包应用
npm run electron:build
```

## 贡献

欢迎贡献代码！请随时提交 Pull Request。

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 发起 Pull Request

## 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。

## 致谢

- [FFmpeg](https://ffmpeg.org/) - 强大的多媒体处理框架
- [Electron](https://www.electronjs.org/) - 跨平台桌面应用开发
- [React](https://react.dev/) - UI 库
- [Tailwind CSS](https://tailwindcss.com/) - 原子化 CSS 框架
- [Lucide Icons](https://lucide.dev/) - 精美图标库

## 注意事项

- macOS 用户首次运行可能需要在「系统偏好设置 > 安全性与隐私」中允许应用运行
- 应用内置了 FFmpeg，无需额外安装
