// FFmpeg Error Diagnosis System
// Parses FFmpeg error messages and provides user-friendly explanations and solutions

export interface ErrorDiagnosis {
  category: string        // Error category
  reason: string          // User-friendly reason
  suggestions: string[]   // Actionable suggestions
  technical: string       // Technical details (original error)
}

export type ErrorCategory =
  | 'codec'           // Codec related errors
  | 'format'          // Format/container errors
  | 'file'            // File access errors
  | 'parameter'       // Invalid parameter errors
  | 'hardware'        // Hardware acceleration errors
  | 'memory'          // Memory/resource errors
  | 'network'         // Network/streaming errors
  | 'unknown'         // Unknown errors

interface ErrorPattern {
  pattern: RegExp
  category: ErrorCategory
  reason: string
  suggestions: string[]
}

const errorPatterns: ErrorPattern[] = [
  // Codec Errors
  {
    pattern: /codec.*not found|unknown codec|encoder.*not found/i,
    category: 'codec',
    reason: '找不到指定的编码器',
    suggestions: [
      '检查 FFmpeg 是否支持该编码器',
      '尝试使用其他编码器（如 h264 代替 h265）',
      '更新 FFmpeg 到最新版本',
    ],
  },
  {
    pattern: /decoder.*not found/i,
    category: 'codec',
    reason: '找不到解码器，无法读取输入文件',
    suggestions: [
      '输入文件可能损坏或格式不受支持',
      '尝试使用其他播放器验证文件是否正常',
      '更新 FFmpeg 到最新版本',
    ],
  },
  {
    pattern: /codec.*not currently supported/i,
    category: 'codec',
    reason: '编码器不支持当前配置',
    suggestions: [
      '检查像素格式是否与编码器兼容',
      '尝试添加 -pix_fmt yuv420p 参数',
      '使用其他编码器',
    ],
  },

  // Format Errors
  {
    pattern: /invalid data found|could not find codec parameters/i,
    category: 'format',
    reason: '输入文件格式无效或损坏',
    suggestions: [
      '验证输入文件是否完整且未损坏',
      '尝试使用其他工具修复文件',
      '检查文件扩展名是否正确',
    ],
  },
  {
    pattern: /output format.*not supported/i,
    category: 'format',
    reason: '不支持该输出格式',
    suggestions: [
      '选择其他输出格式（如 mp4, mkv）',
      '检查文件扩展名拼写',
      '确认 FFmpeg 支持该格式',
    ],
  },
  {
    pattern: /muxer does not support.*codec/i,
    category: 'format',
    reason: '容器格式不支持所选编码器',
    suggestions: [
      '使用兼容的容器格式（如 MKV 支持更多编码器）',
      '更换编码器以匹配容器格式',
      '参考 FFmpeg 编码器-容器兼容性表',
    ],
  },

  // File Access Errors
  {
    pattern: /no such file or directory|cannot find the path/i,
    category: 'file',
    reason: '找不到输入文件',
    suggestions: [
      '检查文件路径是否正确',
      '确认文件未被移动或删除',
      '检查文件名中是否有特殊字符',
    ],
  },
  {
    pattern: /permission denied|access is denied/i,
    category: 'file',
    reason: '没有文件访问权限',
    suggestions: [
      '检查文件或目录权限',
      '确保文件未被其他程序占用',
      '尝试以管理员权限运行',
    ],
  },
  {
    pattern: /disk full|no space left/i,
    category: 'file',
    reason: '磁盘空间不足',
    suggestions: [
      '清理磁盘空间',
      '选择其他输出目录',
      '使用更高的压缩率',
    ],
  },

  // Parameter Errors
  {
    pattern: /invalid argument|unrecognized option/i,
    category: 'parameter',
    reason: '参数设置无效',
    suggestions: [
      '检查参数拼写和格式',
      '参考 FFmpeg 官方文档',
      '移除可疑的高级参数',
    ],
  },
  {
    pattern: /width.*height.*not divisible/i,
    category: 'parameter',
    reason: '分辨率必须是偶数',
    suggestions: [
      '调整宽度和高度为偶数',
      '使用标准分辨率（如 1920x1080）',
      '使用 scale 滤镜自动调整',
    ],
  },
  {
    pattern: /bitrate.*too (low|high)/i,
    category: 'parameter',
    reason: '码率设置超出合理范围',
    suggestions: [
      '使用推荐码率范围',
      '降低分辨率以匹配码率',
      '尝试使用 CRF 质量模式',
    ],
  },

  // Hardware Acceleration Errors
  {
    pattern: /hwaccel.*not available|cannot load.*hwaccel/i,
    category: 'hardware',
    reason: '硬件加速不可用',
    suggestions: [
      '关闭硬件加速选项',
      '更新显卡驱动程序',
      '检查系统是否支持该硬件加速',
    ],
  },
  {
    pattern: /cuda|nvenc.*error/i,
    category: 'hardware',
    reason: 'NVIDIA 硬件加速错误',
    suggestions: [
      '更新 NVIDIA 驱动',
      '关闭 NVENC 硬件加速',
      '检查 GPU 是否支持 NVENC',
    ],
  },

  // Memory/Resource Errors
  {
    pattern: /out of memory|cannot allocate memory/i,
    category: 'memory',
    reason: '内存不足',
    suggestions: [
      '关闭其他占用内存的应用',
      '降低输出分辨率',
      '处理较小的时间段',
    ],
  },
  {
    pattern: /too many packets|buffer.*overflow/i,
    category: 'memory',
    reason: '缓冲区溢出',
    suggestions: [
      '降低并发任务数',
      '使用较低的分辨率或码率',
      '检查输入文件是否正常',
    ],
  },

  // Network/Streaming Errors
  {
    pattern: /connection.*refused|timeout|network.*error/i,
    category: 'network',
    reason: '网络连接失败',
    suggestions: [
      '检查网络连接',
      '验证 URL 地址是否正确',
      '使用代理或更换网络',
    ],
  },
  {
    pattern: /server.*returned|http.*error|403|404|500/i,
    category: 'network',
    reason: '服务器响应错误',
    suggestions: [
      '检查 URL 是否有效',
      '稍后重试',
      '使用备用下载源',
    ],
  },
]

/**
 * Diagnose FFmpeg error and provide user-friendly explanation
 */
export function diagnoseError(errorMessage: string): ErrorDiagnosis {
  if (!errorMessage) {
    return {
      category: 'unknown',
      reason: '未知错误',
      suggestions: ['请查看详细日志获取更多信息'],
      technical: '',
    }
  }

  // Try to match error patterns
  for (const pattern of errorPatterns) {
    if (pattern.pattern.test(errorMessage)) {
      return {
        category: pattern.category,
        reason: pattern.reason,
        suggestions: pattern.suggestions,
        technical: errorMessage,
      }
    }
  }

  // No pattern matched - return generic diagnosis
  return {
    category: 'unknown',
    reason: extractGenericReason(errorMessage),
    suggestions: [
      '查看完整日志了解详细错误信息',
      '检查输入文件和参数设置',
      '尝试使用更简单的参数配置',
    ],
    technical: errorMessage,
  }
}

/**
 * Extract a more readable reason from error message
 */
function extractGenericReason(errorMessage: string): string {
  // Try to extract the main error line
  const lines = errorMessage.split('\n').filter(line => line.trim())

  // Look for lines starting with common error prefixes
  for (const line of lines) {
    if (
      line.includes('Error') ||
      line.includes('error') ||
      line.includes('failed') ||
      line.includes('Failed')
    ) {
      return line.trim()
    }
  }

  // Return first non-empty line if no error line found
  return lines[0]?.trim() || '处理过程中出现错误'
}

/**
 * Get category display name in Chinese
 */
export function getCategoryName(category: ErrorCategory): string {
  const categoryNames: Record<ErrorCategory, string> = {
    codec: '编码器',
    format: '格式',
    file: '文件',
    parameter: '参数',
    hardware: '硬件',
    memory: '内存',
    network: '网络',
    unknown: '未知',
  }
  return categoryNames[category]
}

/**
 * Get category icon emoji
 */
export function getCategoryIcon(category: ErrorCategory): string {
  const categoryIcons: Record<ErrorCategory, string> = {
    codec: '🎬',
    format: '📦',
    file: '📁',
    parameter: '⚙️',
    hardware: '💻',
    memory: '🧠',
    network: '🌐',
    unknown: '❓',
  }
  return categoryIcons[category]
}
