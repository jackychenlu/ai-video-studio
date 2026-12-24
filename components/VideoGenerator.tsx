'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Play, 
  Palette, 
  Camera, 
  Music, 
  Mic, 
  Clock, 
  Monitor,
  Upload,
  X
} from 'lucide-react'
import { VideoSettings } from '@/types/video'
import { useVideoStore } from '@/store/videoStore'
import { buildScenes } from '@/lib/storyboard'

export default function VideoGenerator() {
  const { generateProject, isGenerating, draft } = useVideoStore()
  const [activeTab, setActiveTab] = useState('basic')
  const [description, setDescription] = useState('')
  const [keywords, setKeywords] = useState('')
  const [settings, setSettings] = useState<VideoSettings>({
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
  })

  const [uploadedFiles, setUploadedFiles] = useState<{
    audio?: File
    images: File[]
  }>({ images: [] })

  // 點範例、「修改後重做」，或製作失敗退回時，把內容帶回表單
  const [appliedDraft, setAppliedDraft] = useState<typeof draft>(null)
  if (draft !== appliedDraft) {
    setAppliedDraft(draft)
    if (draft) {
      setDescription(draft.description)
      if (draft.settings) { // 範例只換文字，設定照舊
        const { referenceImages, customAudio, ...rest } = draft.settings
        setKeywords(draft.keywords.join('、'))
        setSettings(rest)
        setUploadedFiles({ audio: customAudio, images: referenceImages ?? [] })
      }
    }
  }

  const handleFileUpload = (files: FileList, type: 'audio' | 'images') => {
    if (type === 'audio') {
      setUploadedFiles(prev => ({ ...prev, audio: files[0] }))
    } else {
      setUploadedFiles(prev => ({ 
        ...prev, 
        images: [...prev.images, ...Array.from(files)]
      }))
    }
  }

  const removeFile = (index: number, type: 'audio' | 'images') => {
    if (type === 'audio') {
      setUploadedFiles(prev => ({ ...prev, audio: undefined }))
    } else {
      setUploadedFiles(prev => ({
        ...prev,
        images: prev.images.filter((_, i) => i !== index)
      }))
    }
  }

  const handleGenerate = async () => {
    if (!description.trim()) return
    await generateProject(
      description,
      { ...settings, customAudio: uploadedFiles.audio, referenceImages: uploadedFiles.images },
      keywords.split(/[、,，\s]+/).filter(Boolean)
    )
  }

  const tabs = [
    { id: 'basic', label: '基本設定', icon: Play },
    { id: 'style', label: '視覺風格', icon: Palette },
    { id: 'camera', label: '鏡頭設定', icon: Camera },
    { id: 'audio', label: '音效語音', icon: Music },
    { id: 'advanced', label: '進階選項', icon: Monitor }
  ]

  return (
    <div className="space-y-6">
      {/* 主要輸入區域 */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">影片內容描述</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              請輸入您的影片主題或故事腳本 *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="請提供詳細的故事情節、場景描述、人物動作、情感表達、對話內容等關鍵元素。描述越詳細，AI 理解越精準。"
              className="input-field h-32 resize-none"
              disabled={isGenerating}
            />
            <p className="text-sm text-gray-500 mt-1">
              每句話會變成一個場景{description.trim() && `，目前會有 ${buildScenes(description, settings.duration).length} 個`}。沒有設定 AI 影片服務時，影片直接在你的瀏覽器裡製作。
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              關鍵詞或標籤（選填）
            </label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="例如：科幻、奇幻、歷史、浪漫、動作、喜劇、卡通、寫實、賽博龐克、復古等"
              className="input-field"
              disabled={isGenerating}
            />
          </div>
        </div>
      </div>

      {/* 設定選項 */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">影片設定</h2>
          <button
            onClick={handleGenerate}
            disabled={!description.trim() || isGenerating}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <Play className="w-4 h-4" />
            <span>{isGenerating ? '生成中...' : '開始生成'}</span>
          </button>
        </div>

        {/* 標籤頁 */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm
                    ${activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* 標籤頁內容 */}
        <div className="space-y-6">
          {/* 基本設定 */}
          {activeTab === 'basic' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  影片時長
                </label>
                <div className="flex items-center space-x-4">
                  <input
                    type="range"
                    min="10"
                    max="60"
                    step="5"
                    value={settings.duration}
                    onChange={(e) => setSettings(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                    className="flex-1"
                  />
                  <span className="text-sm font-medium w-12">{settings.duration}秒</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  影片比例
                </label>
                <select
                  value={settings.aspectRatio}
                  onChange={(e) => setSettings(prev => ({ ...prev, aspectRatio: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="16:9">16:9 (寬螢幕)</option>
                  <option value="9:16">9:16 (直式)</option>
                  <option value="1:1">1:1 (正方形)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  解析度
                </label>
                <select
                  value={settings.resolution}
                  onChange={(e) => setSettings(prev => ({ ...prev, resolution: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="1080p">1080p (Full HD)</option>
                  <option value="2K">2K</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  生成品質
                </label>
                <select
                  value={settings.quality}
                  onChange={(e) => setSettings(prev => ({ ...prev, quality: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="standard">標準</option>
                  <option value="high">高畫質</option>
                </select>
              </div>
            </div>
          )}

          {/* 視覺風格 */}
          {activeTab === 'style' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  視覺風格
                </label>
                <select
                  value={settings.visualStyle}
                  onChange={(e) => setSettings(prev => ({ ...prev, visualStyle: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="realistic">寫實</option>
                  <option value="cartoon">卡通動畫</option>
                  <option value="oil-painting">油畫</option>
                  <option value="ink-wash">水墨</option>
                  <option value="3d-animation">3D 動畫</option>
                  <option value="futuristic">未來主義</option>
                  <option value="vintage">復古膠片</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  色彩氛圍
                </label>
                <select
                  value={settings.colorMood}
                  onChange={(e) => setSettings(prev => ({ ...prev, colorMood: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="bright">明亮</option>
                  <option value="warm">溫暖</option>
                  <option value="vibrant">鮮豔</option>
                  <option value="soft">柔和</option>
                  <option value="dark">暗沉</option>
                </select>
              </div>
            </div>
          )}

          {/* 鏡頭設定 */}
          {activeTab === 'camera' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  鏡頭運動
                </label>
                <select
                  value={settings.cameraMovement}
                  onChange={(e) => setSettings(prev => ({ ...prev, cameraMovement: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="static">靜態</option>
                  <option value="pan-left">平移 (向左)</option>
                  <option value="pan-right">平移 (向右)</option>
                  <option value="zoom-in">推拉 (拉近)</option>
                  <option value="zoom-out">推拉 (推遠)</option>
                  <option value="close-up">特寫</option>
                  <option value="wide-angle">廣角</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  構圖偏好
                </label>
                <select
                  value={settings.composition}
                  onChange={(e) => setSettings(prev => ({ ...prev, composition: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="wide-shot">大場景</option>
                  <option value="medium-shot">中景</option>
                  <option value="close-up">人物特寫</option>
                </select>
              </div>
            </div>
          )}

          {/* 音效語音 */}
          {activeTab === 'audio' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  背景音樂
                </label>
                <select
                  value={settings.backgroundMusic}
                  onChange={(e) => setSettings(prev => ({ ...prev, backgroundMusic: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="none">無音樂</option>
                  <option value="upbeat">輕快</option>
                  <option value="epic">史詩</option>
                  <option value="lyrical">抒情</option>
                  <option value="sci-fi">科幻</option>
                  <option value="nature">大自然音效</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  上傳自訂音訊檔案
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => e.target.files && handleFileUpload(e.target.files, 'audio')}
                    className="hidden"
                    id="audio-upload"
                  />
                  <label htmlFor="audio-upload" className="cursor-pointer text-primary-600 hover:text-primary-700">
                    選擇音訊檔案
                  </label>
                </div>
                {uploadedFiles.audio && (
                  <div className="mt-2 flex items-center justify-between bg-gray-50 p-2 rounded">
                    <span className="text-sm">{uploadedFiles.audio.name}</span>
                    <button
                      onClick={() => removeFile(0, 'audio')}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="narration"
                    checked={settings.narration.enabled}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      narration: { ...prev.narration, enabled: e.target.checked }
                    }))}
                    className="rounded"
                  />
                  <label htmlFor="narration" className="text-sm font-medium text-gray-700">
                    啟用 AI 旁白
                  </label>
                  <span className="text-xs text-gray-500">在瀏覽器裡製作時沒有語音，這段文字會改當字幕</span>
                </div>

                {settings.narration.enabled && (
                  <div className="space-y-4 pl-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        旁白內容
                      </label>
                      <textarea
                        value={settings.narration.content || ''}
                        onChange={(e) => setSettings(prev => ({
                          ...prev,
                          narration: { ...prev.narration, content: e.target.value }
                        }))}
                        placeholder="輸入旁白或對話內容"
                        className="input-field h-20 resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          語音風格
                        </label>
                        <select
                          value={settings.narration.voice}
                          onChange={(e) => setSettings(prev => ({
                            ...prev,
                            narration: { ...prev.narration, voice: e.target.value as any }
                          }))}
                          className="input-field"
                        >
                          <option value="male">男聲</option>
                          <option value="female">女聲</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          語氣
                        </label>
                        <select
                          value={settings.narration.tone}
                          onChange={(e) => setSettings(prev => ({
                            ...prev,
                            narration: { ...prev.narration, tone: e.target.value as any }
                          }))}
                          className="input-field"
                        >
                          <option value="cheerful">愉悅</option>
                          <option value="serious">嚴肅</option>
                          <option value="calm">平靜</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 進階選項 */}
          {activeTab === 'advanced' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  角色/物件描述
                </label>
                <textarea
                  placeholder="描述影片中的主要角色或物件，例如：一個戴眼鏡的聰明機器人、一艘老舊的太空飛船"
                  className="input-field h-20 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  上傳圖片（依序當作各場景的畫面）
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => e.target.files && handleFileUpload(e.target.files, 'images')}
                    className="hidden"
                    id="image-upload"
                  />
                  <label htmlFor="image-upload" className="cursor-pointer text-primary-600 hover:text-primary-700">
                    選擇圖片檔案
                  </label>
                </div>
                {uploadedFiles.images.length > 0 && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {uploadedFiles.images.map((file, index) => (
                      <div key={index} className="relative bg-gray-50 p-2 rounded">
                        <span className="text-sm truncate block">{file.name}</span>
                        <button
                          onClick={() => removeFile(index, 'images')}
                          className="absolute top-1 right-1 text-red-500 hover:text-red-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 