'use client'

import { useState, useRef } from 'react'
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Download, 
  Share2, 
  Maximize,
  RotateCcw
} from 'lucide-react'
import { VideoProject } from '@/types/video'
import { downloadVideo, shareVideo } from '@/lib/download'

interface VideoPreviewProps {
  video: VideoProject
  onReuse: () => void
  onDownloaded: () => void
}

export default function VideoPreview({ video, onReuse, onDownloaded }: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(video.duration ?? video.settings.duration)
  const [isBusy, setIsBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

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

  const handleMuteToggle = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  const handleTimeUpdate = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value)
    if (videoRef.current) {
      videoRef.current.currentTime = newTime
    }
    setCurrentTime(newTime)
  }

  const handleVideoTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime)
    }
  }

  const handleVideoLoadedMetadata = () => {
    if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
      setDuration(videoRef.current.duration)
    }
  }

  const handleVideoEnded = () => {
    setIsPlaying(false)
    setCurrentTime(0)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true)
    setMessage(null)
    try {
      await action()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '發生錯誤，請稍後再試')
    } finally {
      setIsBusy(false)
    }
  }

  const handleDownload = () => run(async () => {
    await downloadVideo(video)
    onDownloaded()
  })

  const handleFullscreen = () => run(async () => {
    await videoRef.current?.requestFullscreen()
  })

  return (
    <div className="space-y-6">
      {/* 影片播放器 */}
      <div className="card">
        <div className="relative bg-black rounded-lg overflow-hidden">
          {/* 影片預覽區域 */}
          <div className="aspect-video bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
            {video.videoUrl ? (
              <video
                ref={videoRef}
                src={video.videoUrl}
                className="w-full h-full object-contain"
                onLoadedMetadata={handleVideoLoadedMetadata}
                onTimeUpdate={handleVideoTimeUpdate}
                onEnded={handleVideoEnded}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                controls={false}
                preload="metadata"
              />
            ) : (
              <div className="text-center text-white">
                <div className="w-16 h-16 bg-primary-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <Play className="w-8 h-8" />
                </div>
                <p className="text-lg font-medium">這個專案沒有影片</p>
                <p className="text-sm text-gray-300">可以用同一組設定重做一次</p>
              </div>
            )}
          </div>

          {/* 播放控制列 */}
          {video.videoUrl && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <div className="flex items-center space-x-4">
                <button
                  onClick={handlePlayPause}
                  className="text-white hover:text-primary-400 transition-colors"
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                </button>

                <div className="flex-1">
                  <input
                    type="range"
                    min="0"
                    max={duration}
                    step="0.1"
                    aria-label="播放位置"
                    value={currentTime}
                    onChange={handleTimeUpdate}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
                  />
                </div>

                <div className="text-white text-sm">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </div>

                <button
                  onClick={handleMuteToggle}
                  className="text-white hover:text-primary-400 transition-colors"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>

                <button onClick={handleFullscreen} aria-label="全螢幕" className="text-white hover:text-primary-400 transition-colors">
                  <Maximize className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 影片資訊 */}
        <div className="mt-4">
          <h3 className="text-lg font-semibold mb-2">{video.name}</h3>
          <p className="text-gray-600 mb-3">{video.description}</p>
          
          <div className="flex flex-wrap gap-2 mb-4">
            {video.keywords.map((keyword, index) => (
              <span key={index} className="px-2 py-1 bg-gray-100 text-xs rounded-full text-gray-600">
                {keyword}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              <span>解析度: {video.settings.resolution}</span>
              <span className="mx-2">•</span>
              <span>時長: {video.settings.duration}秒</span>
              <span className="mx-2">•</span>
              <span>風格: {video.settings.visualStyle}</span>
              {video.fileSize && <>
                <span className="mx-2">•</span>
                <span>{(video.fileSize / 1024 / 1024).toFixed(1)} MB</span>
              </>}
            </div>

            <div className="flex space-x-2">
              <button
                onClick={onReuse}
                className="btn-secondary flex items-center space-x-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>修改後重做</span>
              </button>
              
              <button
                onClick={() => run(() => shareVideo(video))}
                disabled={isBusy || !video.videoUrl}
                className="btn-secondary flex items-center space-x-2"
              >
                <Share2 className="w-4 h-4" />
                <span>分享</span>
              </button>
              
              <button
                onClick={handleDownload}
                disabled={isBusy || !video.videoUrl}
                className="btn-primary flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>下載</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {message && (
        <div role="alert" className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700">{message}</div>
      )}

      {/* 版本選擇 */}
      {video.versions && video.versions.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">生成版本</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {video.versions.map((version, index) => (
              <div
                key={version.id}
                className="border border-gray-200 rounded-lg p-3 cursor-pointer hover:border-primary-300 transition-colors"
              >
                <div className="aspect-video bg-gray-100 rounded mb-2 flex items-center justify-center">
                  <Play className="w-8 h-8 text-gray-400" />
                </div>
                <div className="text-sm">
                  <p className="font-medium">版本 {index + 1}</p>
                  <p className="text-gray-500">{version.name}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
} 