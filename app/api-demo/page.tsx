'use client'

import { useState } from 'react'

export default function APIDemoPage() {
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const testAsyncAPI = async () => {
    setLoading(true)
    try {
      // 1. 發送生成請求
      console.log('1. 發送生成請求...')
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

      const initialResult = await response.json()
      console.log('2. 初始回應:', initialResult)
      
      setResults(prev => [...prev, {
        step: '初始請求',
        timestamp: new Date().toISOString(),
        data: initialResult
      }])

      if (initialResult.status === 'processing') {
        // 3. 開始輪詢狀態
        const jobId = initialResult.id
        let attempts = 0
        const maxAttempts = 10

        const pollStatus = async () => {
          attempts++
          console.log(`3. 輪詢狀態 (${attempts}/${maxAttempts})...`)
          
          const statusResponse = await fetch(`/api/generate?id=${jobId}`)
          const statusResult = await statusResponse.json()
          
          console.log('狀態回應:', statusResult)
          
          setResults(prev => [...prev, {
            step: `輪詢 ${attempts}`,
            timestamp: new Date().toISOString(),
            data: statusResult
          }])

          if (statusResult.status === 'completed') {
            console.log('4. 任務完成！')
            setResults(prev => [...prev, {
              step: '任務完成',
              timestamp: new Date().toISOString(),
              data: statusResult
            }])
            setLoading(false)
            return
          } else if (statusResult.status === 'failed') {
            console.log('4. 任務失敗！')
            setResults(prev => [...prev, {
              step: '任務失敗',
              timestamp: new Date().toISOString(),
              data: statusResult
            }])
            setLoading(false)
            return
          } else if (attempts < maxAttempts) {
            // 繼續輪詢
            setTimeout(pollStatus, 2000)
          } else {
            console.log('4. 輪詢超時！')
            setResults(prev => [...prev, {
              step: '輪詢超時',
              timestamp: new Date().toISOString(),
              data: { error: '輪詢超時' }
            }])
            setLoading(false)
          }
        }

        // 開始輪詢
        setTimeout(pollStatus, 2000)
      } else {
        setLoading(false)
      }
    } catch (error) {
      console.error('API 測試錯誤:', error)
      setResults(prev => [...prev, {
        step: '錯誤',
        timestamp: new Date().toISOString(),
        data: { error: error instanceof Error ? error.message : '未知錯誤' }
      }])
      setLoading(false)
    }
  }

  const clearResults = () => {
    setResults([])
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">AI 影片生成 API 回應格式演示</h1>
      
      <div className="mb-6 space-x-4">
        <button
          onClick={testAsyncAPI}
          disabled={loading}
          className="btn-primary"
        >
          {loading ? '測試中...' : '測試異步 API'}
        </button>
        
        <button
          onClick={clearResults}
          className="btn-secondary"
        >
          清除結果
        </button>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">API 回應格式說明</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 異步處理模式 */}
          <div className="card">
            <h3 className="text-md font-semibold mb-3">🔄 異步處理模式（推薦）</h3>
            <div className="space-y-2 text-sm">
              <div>
                <strong>1. 初始回應：</strong>
                <pre className="bg-gray-100 p-2 rounded mt-1 text-xs overflow-auto">
{`{
  "id": "job_123456789",
  "status": "processing",
  "created_at": "2024-01-01T12:00:00Z",
  "estimated_completion": "2024-01-01T12:05:00Z",
  "progress": 0
}`}
                </pre>
              </div>
              <div>
                <strong>2. 狀態檢查：</strong>
                <pre className="bg-gray-100 p-2 rounded mt-1 text-xs overflow-auto">
{`{
  "id": "job_123456789",
  "status": "completed",
  "progress": 100,
  "output": {
    "video_url": "https://cdn.example.com/video.mp4",
    "thumbnail_url": "https://cdn.example.com/thumb.jpg",
    "duration": 30,
    "file_size": 5242880
  }
}`}
                </pre>
              </div>
            </div>
          </div>

          {/* 同步處理模式 */}
          <div className="card">
            <h3 className="text-md font-semibold mb-3">⚡ 同步處理模式</h3>
            <div className="space-y-2 text-sm">
              <div>
                <strong>直接回應：</strong>
                <pre className="bg-gray-100 p-2 rounded mt-1 text-xs overflow-auto">
{`{
  "id": "job_123456789",
  "status": "completed",
  "video_url": "https://cdn.example.com/video.mp4",
  "thumbnail_url": "https://cdn.example.com/thumb.jpg",
  "duration": 30,
  "file_size": 5242880
}`}
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* 測試結果 */}
        {results.length > 0 && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">測試結果</h3>
            <div className="space-y-4">
              {results.map((result, index) => (
                <div key={index} className="border border-gray-200 rounded p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{result.step}</span>
                    <span className="text-sm text-gray-500">{result.timestamp}</span>
                  </div>
                  <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-40">
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 