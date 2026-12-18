import { NextRequest, NextResponse } from 'next/server'

// 語音合成 API 配置
const TTS_API_URL = process.env.TTS_API_URL || 'https://api.elevenlabs.io/v1/text-to-speech'
const TTS_API_KEY = process.env.TTS_API_KEY

export async function POST(request: NextRequest) {
    // 在 try 外宣告，catch 回退到模擬模式時才拿得到
    let text = ''
    let voice = ''
    let tone = ''
    try {
        const body = await request.json()
        ;({ text, voice, tone } = body)

        if (!text) {
            return NextResponse.json(
                { error: '缺少文字內容' },
                { status: 400 }
            )
        }

        // 檢查 API 金鑰
        if (!TTS_API_KEY) {
            console.warn('TTS_API_KEY 未設定，使用模擬模式')
            return await handleMockTTS(text, voice, tone)
        }

        // 構建 TTS 請求
        const ttsRequest = {
            text,
            voice_id: getVoiceId(voice, tone),
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
                stability: 0.5,
                similarity_boost: 0.75
            }
        }

        // 調用 TTS API
        const response = await fetch(TTS_API_URL, {
            method: 'POST',
            headers: {
                'xi-api-key': TTS_API_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(ttsRequest)
        })

        if (!response.ok) {
            throw new Error(`TTS API 錯誤: ${response.status}`)
        }

        // 獲取音訊數據
        const audioBuffer = await response.arrayBuffer()

        return new NextResponse(audioBuffer, {
            headers: {
                'Content-Type': 'audio/mpeg',
                'Content-Length': audioBuffer.byteLength.toString()
            }
        })

    } catch (error) {
        console.error('語音合成錯誤:', error)

        // 如果 TTS API 失敗，回退到模擬模式
        if (TTS_API_KEY) {
            console.log('TTS API 失敗，回退到模擬模式')
            return await handleMockTTS(text, voice, tone)
        }

        return NextResponse.json(
            { error: '語音合成失敗' },
            { status: 500 }
        )
    }
}

// 根據語音和語氣選擇 Voice ID
function getVoiceId(voice: string, tone: string): string {
    // ElevenLabs 的預設 Voice IDs
    const voiceMap = {
        'male': {
            'cheerful': 'pNInz6obpgDQGcFmaJgB', // Adam
            'serious': 'VR6AewLTigWG4xSOukaG', // Arnold
            'calm': 'ThT5KcBeYPX3keUQqHPh'     // Josh
        },
        'female': {
            'cheerful': '21m00Tcm4TlvDq8ikWAM', // Rachel
            'serious': 'EXAVITQu4vr4xnSDxMaL', // Bella
            'calm': 'AZnzlk1XvdvUeBnXmlld'     // Domi
        }
    }

    return voiceMap[voice as keyof typeof voiceMap]?.[tone as keyof typeof voiceMap.male] ||
        voiceMap.female.cheerful // 預設值
}

// 模擬 TTS 處理
async function handleMockTTS(text: string, voice: string, tone: string) {
    console.log('使用模擬模式生成語音:', { text, voice, tone })

    // 模擬處理時間
    await new Promise(resolve => setTimeout(resolve, 1000))

    // 返回一個簡單的音訊檔案（實際應用中應該生成真實的音訊）
    return NextResponse.json({
        success: true,
        audioUrl: '/api/demo-audio',
        duration: text.length * 0.1, // 估算時長
        message: '模擬語音生成完成'
    })
} 