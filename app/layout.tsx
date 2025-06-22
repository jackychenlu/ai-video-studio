import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'AI 影匠 - 您的文字，我們的 AI，轉化為令人驚嘆的影片',
  description: '使用先進的 AI 技術，將您的文字描述轉化為高品質的影片內容。支援多種視覺風格、音效和編輯功能。',
  keywords: 'AI影片生成, 文字轉影片, 影片製作, AI影匠, 影片編輯',
  authors: [{ name: 'AI 影匠團隊' }],
  viewport: 'width=device-width, initial-scale=1',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-TW">
      <body className={inter.className}>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
          {children}
        </div>
      </body>
    </html>
  )
} 