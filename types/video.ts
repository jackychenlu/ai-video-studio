export interface VideoSettings {
    // 基本設定
    duration: number // 秒數
    aspectRatio: '16:9' | '9:16' | '1:1'
    resolution: '1080p' | '2K'
    quality: 'standard' | 'high'

    // 視覺風格
    visualStyle: 'cartoon' | 'realistic' | 'oil-painting' | 'ink-wash' | '3d-animation' | 'futuristic' | 'vintage'
    colorMood: 'bright' | 'warm' | 'vibrant' | 'soft' | 'dark'

    // 鏡頭設定
    cameraMovement: 'static' | 'pan-left' | 'pan-right' | 'zoom-in' | 'zoom-out' | 'close-up' | 'wide-angle'
    composition: 'wide-shot' | 'close-up' | 'medium-shot'

    // 音效設定
    backgroundMusic: 'upbeat' | 'epic' | 'lyrical' | 'sci-fi' | 'nature' | 'none'
    customAudio?: File

    // 語音設定
    narration: {
        enabled: boolean
        content?: string
        voice: 'male' | 'female'
        tone: 'cheerful' | 'serious' | 'calm'
    }

    // 角色/物件描述
    characters?: string[]
    objects?: string[]
    referenceImages?: File[]
}

export interface VideoProject {
    id: string
    name: string
    description: string
    keywords: string[]
    settings: VideoSettings
    status: 'generating' | 'completed' | 'failed'
    createdAt: Date
    updatedAt: Date

    // 生成的影片
    videoUrl?: string
    mimeType?: string
    error?: string
    thumbnailUrl?: string
    duration?: number
    fileSize?: number

    // 編輯版本
    versions?: {
        id: string
        name: string
        videoUrl: string
        createdAt: Date
    }[]

    // 分享設定
    shareSettings?: {
        isPublic: boolean
        shareUrl?: string
        platforms?: ('youtube' | 'facebook' | 'instagram' | 'tiktok')[]
    }
}

export interface GenerationProgress {
    step: 'preparing' | 'generating' | 'processing' | 'finalizing'
    progress: number // 0-100
    estimatedTime: number // 秒數
    currentFrame?: number
    totalFrames?: number
}

export interface VideoEditOptions {
    trim?: {
        start: number
        end: number
    }
    filters?: {
        type: 'vintage' | 'cinematic' | 'soft-focus' | 'black-white'
        intensity: number // 0-100
    }
    audio?: {
        volume: number // 0-100
        fadeIn?: number
        fadeOut?: number
    }
    text?: {
        content: string
        position: 'top' | 'center' | 'bottom'
        style: 'simple' | 'elegant' | 'bold'
    }
} 