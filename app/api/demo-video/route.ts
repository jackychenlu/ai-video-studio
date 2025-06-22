import { NextResponse } from 'next/server'

export async function GET() {
    // 返回一個簡單的 SVG 作為演示影片
    const svg = `
    <svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#1f2937"/>
      <text x="50%" y="50%" text-anchor="middle" fill="white" font-size="48" font-family="Arial">
        AI 影匠 - 演示影片
      </text>
      <text x="50%" y="60%" text-anchor="middle" fill="#9ca3af" font-size="24" font-family="Arial">
        您的文字，我們的 AI，轉化為令人驚嘆的影片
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