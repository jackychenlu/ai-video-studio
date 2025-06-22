import { NextRequest, NextResponse } from 'next/server'

// AI 影片生成服務配置
const AI_VIDEO_API_URL = process.env.AI_VIDEO_API_URL || 'https://api.runwayml.com/v1/video/generate'
const AI_VIDEO_API_KEY = process.env.AI_VIDEO_API_KEY

// 模擬的影片生成任務存儲
const mockJobs = new Map()

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const description = body.description
        const settings = body.settings
        console.log('進入生成API。');
        console.log('環境變數檢查:', {
            AI_VIDEO_API_KEY: AI_VIDEO_API_KEY ? '已設定' : '未設定',
            AI_VIDEO_API_URL: AI_VIDEO_API_URL
        });

        // 檢查 API 金鑰是否有效（不是預設值）
        const hasValidAPIKey = AI_VIDEO_API_KEY &&
            AI_VIDEO_API_KEY !== 'your_api_key_here' &&
            AI_VIDEO_API_KEY !== 'test_key_for_development'

        if (!hasValidAPIKey) {
            console.warn('AI_VIDEO_API_KEY 未設定或無效，使用模擬模式')
            return await handleMockGeneration(description, settings)
        }

        console.log('使用真實 AI API 生成影片...')

        // 構建 AI 服務請求
        const aiRequest = {
            prompt: description,
            duration: settings.duration,
            aspect_ratio: settings.aspectRatio,
            resolution: settings.resolution,
            style: settings.visualStyle,
            camera_movement: settings.cameraMovement,
            background_music: settings.backgroundMusic,
            narration: settings.narration.enabled ? {
                content: settings.narration.content,
                voice: settings.narration.voice,
                tone: settings.narration.tone
            } : undefined
        }

        console.log('AI 請求內容:', aiRequest)

        // 調用 AI 影片生成 API
        const response = await fetch(AI_VIDEO_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${AI_VIDEO_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(aiRequest)
        })

        if (!response.ok) {
            throw new Error(`AI API 錯誤: ${response.status}`)
        }

        const result = await response.json()
        console.log('AI API 回應:', result)

        return NextResponse.json({
            id: result.id || Date.now().toString(),
            status: 'completed',
            videoUrl: result.video_url,
            thumbnailUrl: result.thumbnail_url,
            duration: settings.duration,
            fileSize: result.file_size || 1024 * 1024 * 5,
            createdAt: new Date().toISOString()
        })

    } catch (error) {
        console.error('影片生成錯誤:', error)

        // 如果 AI API 失敗，回退到模擬模式
        if (AI_VIDEO_API_KEY && AI_VIDEO_API_KEY !== 'your_api_key_here') {
            console.log('AI API 失敗，回退到模擬模式')
            // 從錯誤中提取參數或使用預設值
            return await handleMockGeneration('影片生成失敗', { duration: 30 })
        }

        return NextResponse.json(
            { error: '影片生成失敗' },
            { status: 500 }
        )
    }
}

// 模擬生成處理 - 模擬真實的 AI 服務回應格式
async function handleMockGeneration(description: string, settings: any) {
    console.log('使用模擬模式生成影片:', { description, settings })

    // 生成唯一的任務 ID
    const jobId = `mock_job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // 模擬異步處理 - 立即返回處理中的狀態
    const initialResponse = {
        id: jobId,
        status: 'processing',
        created_at: new Date().toISOString(),
        estimated_completion: new Date(Date.now() + 30000).toISOString(), // 30秒後完成
        progress: 0
    }

    // 將任務存儲在記憶體中（實際應用中應該使用資料庫）
    mockJobs.set(jobId, {
        ...initialResponse,
        description,
        settings,
        startTime: Date.now(),
        status: 'processing'
    })

    // 模擬後台處理
    setTimeout(() => {
        const job = mockJobs.get(jobId)
        if (job) {
            job.status = 'completed'
            job.progress = 100
            job.completed_at = new Date().toISOString()
            job.output = {
                video_url: `/api/test-video`,
                thumbnail_url: `/api/demo-thumbnail?job=${jobId}`,
                duration: settings.duration,
                file_size: 9.8 * 1024 * 1024, // 9.8MB
                format: 'mp4',
                resolution: settings.resolution,
                aspect_ratio: settings.aspectRatio,
                title: 'testcase1.mp4',
                description: description
            }
            mockJobs.set(jobId, job)
        }
    }, 3000) // 3秒後完成

    console.log('模擬任務已創建:', jobId)

    return NextResponse.json(initialResponse)
}

// 狀態檢查 API
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const jobId = searchParams.get('id')

    if (!jobId) {
        return NextResponse.json(
            { error: '缺少任務 ID' },
            { status: 400 }
        )
    }

    const job = mockJobs.get(jobId)
    if (!job) {
        return NextResponse.json(
            { error: '任務不存在' },
            { status: 404 }
        )
    }

    // 計算進度
    if (job.status === 'processing') {
        const elapsed = Date.now() - job.startTime
        const total = 3000 // 3秒總時間
        job.progress = Math.min(Math.floor((elapsed / total) * 100), 99)
    }

    return NextResponse.json({
        id: jobId,
        status: job.status,
        progress: job.progress,
        created_at: job.created_at,
        completed_at: job.completed_at,
        output: job.output,
        error: job.error
    })
} 