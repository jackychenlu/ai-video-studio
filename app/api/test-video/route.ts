import { NextRequest } from 'next/server'
import { createReadStream, existsSync, statSync } from 'fs'
import { join } from 'path'

export async function GET(request: NextRequest) {
    const videoPath = join(process.cwd(), 'testcase', 'testcase1.mp4')
    if (!existsSync(videoPath)) {
        return new Response(JSON.stringify({ error: '檔案不存在' }), { status: 404 })
    }

    const stat = statSync(videoPath)
    const range = request.headers.get('range')

    // 基礎 CORS 標頭
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD',
        'Access-Control-Allow-Headers': 'Range',
        'Content-Type': 'video/mp4',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
    }

    if (range) {
        // 處理分段請求
        const parts = range.replace(/bytes=/, '').split('-')
        const start = parseInt(parts[0], 10)
        const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1
        const chunkSize = (end - start) + 1
        const file = createReadStream(videoPath, { start, end })
        return new Response(file as any, {
            status: 206,
            headers: {
                ...corsHeaders,
                'Content-Range': `bytes ${start}-${end}/${stat.size}`,
                'Content-Length': chunkSize.toString(),
            }
        })
    } else {
        // 一般請求
        const file = createReadStream(videoPath)
        return new Response(file as any, {
            headers: {
                ...corsHeaders,
                'Content-Length': stat.size.toString(),
            }
        })
    }
} 