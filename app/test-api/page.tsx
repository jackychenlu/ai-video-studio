'use client'

import { useState } from 'react'

export default function TestAPIPage() {
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testGenerateAPI = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          description: '一隻可愛的小貓在花園裡玩耍',
          settings: {
            duration: 30,
            aspectRatio: '16:9',
            resolution: '1080p',
            quality: 'standard',
            visualStyle: 'realistic',
            colorMood: 'bright',
            cameraMovement: 'static',
            composition: 'medium-shot',
            backgroundMusic: 'none',
            narration: {
              enabled: false,
              voice: 'female',
              tone: 'cheerful'
            }
          }
        })
      })

      const data = await response.json()
      setResult(data)
      console.log('API 測試結果:', data)
    } catch (error) {
      console.error('API 測試錯誤:', error)
      setResult({ error: error instanceof Error ? error.message : String(error) })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">API 路由測試</h1>
      
      <button
        onClick={testGenerateAPI}
        disabled={loading}
        className="btn-primary mb-6"
      >
        {loading ? '測試中...' : '測試生成 API'}
      </button>

      {result && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">測試結果</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
} 