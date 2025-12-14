# FFmpeg Studio

一个基于 Electron + React 的 FFmpeg 可视化客户端，让视频/音频处理变得简单。

## 功能特性

- 📹 **视频转换** - 格式转换、分辨率调整、质量压缩
- 🎵 **音频处理** - 提取音频、格式转换、码率调整
- ✂️ **视频剪辑** - 裁剪片段、合并视频
- 📡 **流媒体下载** - M3U8/HLS 视频下载

## 技术栈

- Electron 28
- React 18 + TypeScript
- Tailwind CSS
- Zustand (状态管理)
- fluent-ffmpeg

## 安装运行

```bash
# 进入项目目录
cd ffmpeg-studio

# 安装依赖 (如果 Electron 下载慢，可设置镜像)
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm install

# 开发模式运行
npm run dev
```

## 项目结构

```
ffmpeg-studio/
├── electron/           # Electron 主进程
│   ├── main.ts        # 主进程入口
│   ├── preload.ts     # 预加载脚本
│   └── ffmpeg/        # FFmpeg 封装
├── src/
│   ├── components/    # React 组件
│   ├── pages/         # 页面
│   ├── stores/        # 状态管理
│   └── types/         # TypeScript 类型
└── package.json
```

## 打包发布

```bash
# 构建应用
npm run electron:build
```

## 注意事项

- 需要系统已安装 FFmpeg 或使用内置的 ffmpeg-static
- macOS 用户可能需要在"系统偏好设置 > 安全性与隐私"中允许应用运行
