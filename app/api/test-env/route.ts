import { NextResponse } from 'next/server'

export async function GET() {
    const envVars = {
        AI_VIDEO_API_KEY: process.env.AI_VIDEO_API_KEY,
        AI_VIDEO_API_URL: process.env.AI_VIDEO_API_URL,
        RUNWAY_ML_API_KEY: process.env.RUNWAY_ML_API_KEY,
        PIKA_LABS_API_KEY: process.env.PIKA_LABS_API_KEY,
        STABILITY_AI_API_KEY: process.env.STABILITY_AI_API_KEY,
        TTS_API_KEY: process.env.TTS_API_KEY,
        NODE_ENV: process.env.NODE_ENV
    }

    return NextResponse.json({
        message: '環境變數檢查',
        envVars,
        hasValidAPIKey: process.env.AI_VIDEO_API_KEY && process.env.AI_VIDEO_API_KEY !== 'your_api_key_here'
    })
} 