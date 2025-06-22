import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const jobId = searchParams.get('job')
    
    // 返回一個貓咪主題的縮圖 SVG
    const svg = `
    <svg width="400" height="225" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#374151"/>
      <rect x="10" y="10" width="380" height="205" fill="#1f2937" rx="8"/>
      
      <!-- 背景草地 -->
      <rect x="10" y="150" width="380" height="65" fill="#22c55e" rx="0"/>
      
      <!-- 貓咪剪影 -->
      <g transform="translate(200, 120)">
        <!-- 貓咪身體 -->
        <ellipse cx="0" cy="20" rx="25" ry="15" fill="#6b7280"/>
        <!-- 貓咪頭部 -->
        <circle cx="0" cy="0" r="15" fill="#6b7280"/>
        <!-- 貓咪耳朵 -->
        <polygon points="-10,-10 -5,-25 0,-10" fill="#6b7280"/>
        <polygon points="10,-10 5,-25 0,-10" fill="#6b7280"/>
        <!-- 貓咪尾巴 -->
        <path d="M 25 20 Q 35 10 40 25" stroke="#6b7280" stroke-width="3" fill="none"/>
        <!-- 貓咪眼睛 -->
        <circle cx="-5" cy="-2" r="2" fill="#fbbf24"/>
        <circle cx="5" cy="-2" r="2" fill="#fbbf24"/>
        <!-- 貓咪鼻子 -->
        <circle cx="0" cy="3" r="1" fill="#ef4444"/>
      </g>
      
      <!-- 標題 -->
      <text x="50%" y="45%" text-anchor="middle" fill="white" font-size="16" font-family="Arial">
        貓咪從遠處跑到畫面中
      </text>
      
      <!-- 播放按鈕 -->
      <circle cx="50%" cy="75%" r="20" fill="#3b82f6"/>
      <polygon points="190,155 190,165 200,160" fill="white"/>
      
      <!-- 影片資訊 -->
      <text x="50%" y="95%" text-anchor="middle" fill="#9ca3af" font-size="12" font-family="Arial">
        測試影片 - 122KB
      </text>
    </svg>
  `

    return new NextResponse(svg, {
        headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'public, max-age=31536000'
        }
    })
} 