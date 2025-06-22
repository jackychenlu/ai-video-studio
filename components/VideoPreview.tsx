'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Download, 
  Share2, 
  Edit3, 
  Scissors,
  Palette,
  Music,
  Maximize,
  RotateCcw
} from 'lucide-react'
import { VideoProject, VideoEditOptions } from '@/types/video'

interface VideoPreviewProps {
  video: VideoProject
  onEdit: (editedVideo: VideoProject) => void
  onDownload: () => void
}

export default function VideoPreview({ video, onEdit, onDownload }: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(30)
  const [showEditPanel, setShowEditPanel] = useState(false)
  const [editOptions, setEditOptions] = useState<VideoEditOptions>({
    audio: { volume: 100 },
    filters: { type: 'cinematic', intensity: 50 }
  })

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
    if (videoRef.current) {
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

  const handleShare = () => {
    // 實現分享功能
    navigator.share?.({
      title: video.name,
      text: video.description,
      url: window.location.href
    }).catch(() => {
      // 降級處理
      navigator.clipboard.writeText(window.location.href)
      alert('連結已複製到剪貼簿')
    })
  }

  const handleDownload = async () => {
    if (!video.videoUrl) return
    try {
      const response = await fetch(video.videoUrl)
      if (!response.ok) throw new Error('無法下載影片')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = video.name ? `${video.name}.mp4` : 'video.mp4'
      document.body.appendChild(a)
      a.click()
      setTimeout(() => {
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }, 100)
    } catch (e) {
      alert('下載失敗，請稍後再試')
    }
  }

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
                className="w-full h-full object-cover"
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
                <p className="text-lg font-medium">影片生成中...</p>
                <p className="text-sm text-gray-300">請稍候，AI 正在處理您的影片</p>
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

                <button className="text-white hover:text-primary-400 transition-colors">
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
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => setShowEditPanel(!showEditPanel)}
                className="btn-secondary flex items-center space-x-2"
              >
                <Edit3 className="w-4 h-4" />
                <span>編輯</span>
              </button>
              
              <button
                onClick={handleShare}
                className="btn-secondary flex items-center space-x-2"
              >
                <Share2 className="w-4 h-4" />
                <span>分享</span>
              </button>
              
              <button
                onClick={handleDownload}
                className="btn-primary flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>下載</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 編輯面板 */}
      {showEditPanel && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="card"
        >
          <h3 className="text-lg font-semibold mb-4">影片編輯</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 剪輯 */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <Scissors className="w-5 h-5 text-primary-600" />
                <h4 className="font-medium">剪輯</h4>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">開始時間</label>
                  <input
                    type="range"
                    min="0"
                    max={duration}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">結束時間</label>
                  <input
                    type="range"
                    min="0"
                    max={duration}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* 濾鏡 */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <Palette className="w-5 h-5 text-primary-600" />
                <h4 className="font-medium">濾鏡</h4>
              </div>
              <div className="space-y-3">
                <select className="input-field">
                  <option value="none">無濾鏡</option>
                  <option value="vintage">復古</option>
                  <option value="cinematic">電影感</option>
                  <option value="soft-focus">柔焦</option>
                  <option value="black-white">黑白</option>
                </select>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">強度</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={editOptions.filters?.intensity || 50}
                    onChange={(e) => setEditOptions(prev => ({
                      ...prev,
                      filters: { ...prev.filters!, intensity: parseInt(e.target.value) }
                    }))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* 音效 */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <Music className="w-5 h-5 text-primary-600" />
                <h4 className="font-medium">音效</h4>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">音量</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={editOptions.audio?.volume || 100}
                    onChange={(e) => setEditOptions(prev => ({
                      ...prev,
                      audio: { ...prev.audio!, volume: parseInt(e.target.value) }
                    }))}
                    className="w-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-secondary text-sm py-1">淡入</button>
                  <button className="btn-secondary text-sm py-1">淡出</button>
                </div>
              </div>
            </div>
          </div>

          {/* 編輯操作按鈕 */}
          <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
            <button className="btn-secondary flex items-center space-x-2">
              <RotateCcw className="w-4 h-4" />
              <span>重置</span>
            </button>
            <button className="btn-primary">套用編輯</button>
          </div>
        </motion.div>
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