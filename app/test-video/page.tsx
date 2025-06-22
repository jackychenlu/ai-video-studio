'use client'

import { useRef, useState } from 'react'

export default function TestVideoPage() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">影片播放測試</h1>
      
      <div className="max-w-2xl mx-auto">
        <div className="bg-black rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            src="/api/test-video"
            className="w-full h-auto"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            controls
            preload="metadata"
          />
        </div>
        
        <div className="mt-4 text-center">
          <button
            onClick={handlePlayPause}
            className="btn-primary"
          >
            {isPlaying ? '暫停' : '播放'}
          </button>
          
          <div className="mt-4 text-sm text-gray-600">
            <p>影片來源: /api/test-video</p>
            <p>播放狀態: {isPlaying ? '播放中' : '已暫停'}</p>
          </div>
        </div>
      </div>
    </div>
  )
} 