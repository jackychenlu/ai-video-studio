// AI 服務整合模組
import { VideoSettings } from '@/types/video'

// AI 服務配置
export interface AIServiceConfig {
    name: string
    apiUrl: string
    apiKey: string
    supportedFeatures: string[]
}

// 支援的 AI 服務
export const AI_SERVICES = {
    RUNWAY_ML: {
        name: 'RunwayML',
        apiUrl: 'https://api.runwayml.com/v1/video/generate',
        apiKey: process.env.RUNWAY_ML_API_KEY || '',
        supportedFeatures: ['text-to-video', 'image-to-video', 'video-editing']
    },
    PIKA_LABS: {
        name: 'Pika Labs',
        apiUrl: 'https://api.pika.art/v1/video/generate',
        apiKey: process.env.PIKA_LABS_API_KEY || '',
        supportedFeatures: ['text-to-video', 'image-to-video']
    },
    STABLE_VIDEO: {
        name: 'Stable Video Diffusion',
        apiUrl: 'https://api.stability.ai/v1/generation/stable-video-diffusion',
        apiKey: process.env.STABILITY_AI_API_KEY || '',
        supportedFeatures: ['text-to-video', 'image-to-video']
    }
}

// 影片生成請求介面
export interface VideoGenerationRequest {
    prompt: string
    duration: number
    aspect_ratio: string
    resolution: string
    style: string
    camera_movement: string
    background_music: string
    narration?: {
        content: string
        voice: string
        tone: string
    }
}

// 影片生成回應介面
export interface VideoGenerationResponse {
    id: string
    status: 'processing' | 'completed' | 'failed'
    video_url?: string
    thumbnail_url?: string
    file_size?: number
    error?: string
}

// AI 服務類別
export class AIServiceManager {
    private config: AIServiceConfig

    constructor(serviceName: keyof typeof AI_SERVICES) {
        this.config = AI_SERVICES[serviceName]
    }

    // 生成影片
    async generateVideo(description: string, settings: VideoSettings): Promise<VideoGenerationResponse> {
        const request: VideoGenerationRequest = {
            prompt: this.buildPrompt(description, settings),
            duration: settings.duration,
            aspect_ratio: settings.aspectRatio,
            resolution: settings.resolution,
            style: settings.visualStyle,
            camera_movement: settings.cameraMovement,
            background_music: settings.backgroundMusic,
            narration: settings.narration.enabled ? {
                content: settings.narration.content || description,
                voice: settings.narration.voice,
                tone: settings.narration.tone
            } : undefined
        }

        try {
            const response = await fetch(this.config.apiUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.config.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request)
            })

            if (!response.ok) {
                throw new Error(`API 錯誤: ${response.status} ${response.statusText}`)
            }

            const result = await response.json()
            return this.normalizeResponse(result)
        } catch (error) {
            console.error(`${this.config.name} API 錯誤:`, error)
            throw error
        }
    }

    // 構建提示詞
    private buildPrompt(description: string, settings: VideoSettings): string {
        let prompt = description

        // 添加風格描述
        const styleDescriptions = {
            'cartoon': '卡通動畫風格，色彩鮮豔',
            'realistic': '寫實風格，逼真細節',
            'oil-painting': '油畫藝術風格，筆觸明顯',
            'ink-wash': '水墨畫風格，黑白灰調',
            '3d-animation': '3D 動畫風格，立體效果',
            'futuristic': '未來科技風格，科幻元素',
            'vintage': '復古膠片風格，懷舊氛圍'
        }

        if (styleDescriptions[settings.visualStyle as keyof typeof styleDescriptions]) {
            prompt += `，${styleDescriptions[settings.visualStyle as keyof typeof styleDescriptions]}`
        }

        // 添加色彩氛圍
        const colorDescriptions = {
            'bright': '明亮色彩',
            'warm': '溫暖色調',
            'vibrant': '鮮豔色彩',
            'soft': '柔和色調',
            'dark': '暗沉色調'
        }

        if (colorDescriptions[settings.colorMood as keyof typeof colorDescriptions]) {
            prompt += `，${colorDescriptions[settings.colorMood as keyof typeof colorDescriptions]}`
        }

        // 添加鏡頭運動
        const cameraDescriptions = {
            'static': '靜態鏡頭',
            'pan-left': '向左平移',
            'pan-right': '向右平移',
            'zoom-in': '拉近鏡頭',
            'zoom-out': '推遠鏡頭',
            'close-up': '特寫鏡頭',
            'wide-angle': '廣角鏡頭'
        }

        if (cameraDescriptions[settings.cameraMovement as keyof typeof cameraDescriptions]) {
            prompt += `，${cameraDescriptions[settings.cameraMovement as keyof typeof cameraDescriptions]}`
        }

        return prompt
    }

    // 標準化回應格式
    private normalizeResponse(result: any): VideoGenerationResponse {
        // 根據不同服務的回應格式進行標準化
        return {
            id: result.id || result.job_id || Date.now().toString(),
            status: result.status || 'completed',
            video_url: result.video_url || result.videoUrl || result.output?.video,
            thumbnail_url: result.thumbnail_url || result.thumbnailUrl || result.output?.thumbnail,
            file_size: result.file_size || result.fileSize,
            error: result.error
        }
    }

    // 檢查服務狀態
    async checkStatus(jobId: string): Promise<VideoGenerationResponse> {
        try {
            const response = await fetch(`${this.config.apiUrl}/status/${jobId}`, {
                headers: {
                    'Authorization': `Bearer ${this.config.apiKey}`
                }
            })

            if (!response.ok) {
                throw new Error(`狀態檢查錯誤: ${response.status}`)
            }

            const result = await response.json()
            return this.normalizeResponse(result)
        } catch (error) {
            console.error(`狀態檢查錯誤:`, error)
            throw error
        }
    }
}

// 預設 AI 服務實例
export const defaultAIService = new AIServiceManager('RUNWAY_ML')

// 根據設定選擇 AI 服務
export function getAIService(serviceName?: string): AIServiceManager {
    if (serviceName && AI_SERVICES[serviceName as keyof typeof AI_SERVICES]) {
        return new AIServiceManager(serviceName as keyof typeof AI_SERVICES)
    }
    return defaultAIService
} 