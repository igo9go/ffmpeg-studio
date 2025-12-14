# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

FFmpeg Studio is an Electron-based desktop application with a React frontend for video/audio processing. It provides a visual interface for common FFmpeg operations like format conversion, trimming, merging, and watermarking.

## Development Commands

### Running the Application
```bash
# Development mode (launches both Vite and Electron)
npm run dev

# Alternative development command (runs concurrently)
npm run electron:dev
```

### Building
```bash
# Full build (TypeScript compile + Vite build + Electron packaging)
npm run build

# Build for distribution
npm run electron:build
```

### TypeScript
```bash
# Type checking (no build output due to noEmit: true)
npx tsc --noEmit
```

Note: The project uses `noEmit: true` in tsconfig.json, so TypeScript compilation is handled by Vite during the build process.

## Architecture

### Three-Layer Architecture

1. **Electron Main Process** (`electron/main.ts`)
   - Creates BrowserWindow with frameless design
   - Handles IPC communication between renderer and Node.js
   - Manages FFmpeg operations through FFmpegWrapper
   - Provides file dialog APIs and window controls

2. **FFmpeg Wrapper Layer** (`electron/ffmpeg/wrapper.ts`)
   - Encapsulates all FFmpeg operations using fluent-ffmpeg
   - Manages task lifecycle (registration, progress, cancellation)
   - Uses ffmpeg-static and ffprobe-static for bundled binaries
   - Handles complex filter operations (watermarks, GIF creation)

3. **React Frontend** (`src/`)
   - Component-based UI with React Router for navigation
   - Zustand stores for state management (tasks, settings, toasts)
   - Tailwind CSS for styling
   - Pages for different operations: Convert, Audio, Edit, Stream, Tools, Watermark

### IPC Communication Pattern

**Main → Renderer (Events)**:
- `ffmpeg:progress` - Progress updates with taskId and percentage
- `ffmpeg:complete` - Task completion notification
- `ffmpeg:error` - Error notifications

**Renderer → Main (Handlers)**:
- `dialog:openFile` / `dialog:saveFile` - File dialogs
- `ffmpeg:getInfo` - Get media metadata
- `ffmpeg:convert` / `ffmpeg:extractAudio` / `ffmpeg:trim` / `ffmpeg:merge` - Processing operations
- `ffmpeg:downloadStream` - M3U8/HLS downloads
- `ffmpeg:screenshot` / `ffmpeg:createGif` - Media manipulation
- `ffmpeg:addTextWatermark` / `ffmpeg:addImageWatermark` - Watermarking
- `ffmpeg:cancel` - Cancel running tasks

All async operations return a taskId for tracking progress through the task store.

### State Management

**Task Store** (`src/stores/taskStore.ts`):
- Central task queue management
- Listens to IPC events to update task status/progress
- Task lifecycle: pending → processing → completed/error
- Supports cancellation and cleanup

**Settings Store** (`src/stores/settingsStore.ts`):
- Application preferences (language, theme, etc.)

**Toast Store** (`src/stores/toastStore.ts`):
- User notifications and feedback

### TypeScript Types

Type definitions are duplicated between:
- `electron/ffmpeg/wrapper.ts` - Backend interface definitions
- `src/types/electron.d.ts` - Frontend IPC API types

**Important**: When adding new FFmpeg operations, update types in both locations to maintain consistency.

### Path Aliasing

The project uses `@/` as an alias for the `src/` directory:
```typescript
import { useTaskStore } from '@/stores/taskStore'
```

Configured in both `vite.config.ts` and `tsconfig.json`.

## Key Implementation Patterns

### Task Management Flow
1. User triggers operation in React component
2. Component calls `window.electronAPI.[operation]` which returns taskId
3. Task is added to taskStore with 'pending' status
4. Main process executes FFmpeg operation
5. Progress events update taskStore via IPC listeners
6. Completion/error events finalize task status

### FFmpeg Task Cancellation
Tasks are tracked in a Map in FFmpegWrapper. The `cancel(taskId)` method sends SIGTERM to the underlying FFmpeg process and cleans up the command reference.

### Temporary File Handling
The merge operation creates unique temporary concat list files to avoid race conditions when multiple merge tasks run concurrently:
```typescript
const listFile = path.join(os.tmpdir(), `ffmpeg_concat_${Date.now()}_${Math.random().toString(36).slice(2)}.txt`)
```

## Common Development Patterns

### Adding a New FFmpeg Operation

1. Add TypeScript interfaces to `electron/ffmpeg/wrapper.ts`
2. Implement method in FFmpegWrapper class with progress callback and task registration
3. Add IPC handler in `electron/main.ts`
4. Add corresponding types and method to `src/types/electron.d.ts`
5. Expose in preload script (`electron/preload.ts`)
6. Create/update UI component to call the operation

### Testing FFmpeg Operations

Since there's no test suite, manually test operations:
1. Run `npm run dev`
2. Use the UI to trigger the operation
3. Monitor console for errors
4. Check output files for correctness
5. Test progress updates and cancellation

## Build Outputs

- `dist/` - Vite-built frontend assets
- `dist-electron/` - Compiled Electron main/preload scripts
- `release/` - Final packaged application (DMG, NSIS, AppImage)

## Platform-Specific Notes

- **macOS**: May require security permissions on first run (System Preferences → Security & Privacy)
- **Windows**: NSIS installer target
- **Linux**: AppImage format
- All platforms use bundled ffmpeg-static/ffprobe-static binaries
