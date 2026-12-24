'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import Header from '@/components/Header'
import VideoGenerator from '@/components/VideoGenerator'
import VideoPreview from '@/components/VideoPreview'
import ProjectLibrary from '@/components/ProjectLibrary'
import { useVideoStore } from '@/store/videoStore'

export default function Home() {
  const {
    projects,
    selectedProject,
    progress,
    error,
    currentStep,
    loadLibrary,
    selectProject,
    deleteProject,
    setCurrentStep,
    reuseProject,
    useExample: applyExample,
    cancelGeneration
  } = useVideoStore()

  useEffect(() => { loadLibrary() }, [loadLibrary])

  return (
    <div className="min-h-screen">
      <Header onHomeClick={() => setCurrentStep(1)} />
      
      <main className="container mx-auto px-4 py-8">
        {/* 步驟指示器 */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
                  ${currentStep >= step 
                    ? 'bg-primary-600 text-white' 
                    : 'bg-gray-200 text-gray-500'
                  }
                `}>
                  {step}
                </div>
                {step < 4 && (
                  <div className={`
                    w-16 h-1 mx-2
                    ${currentStep > step ? 'bg-primary-600' : 'bg-gray-200'}
                  `} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-center mt-4 space-x-8 text-sm text-gray-600">
            <span>1. 輸入描述</span>
            <span>2. 生成影片</span>
            <span>3. 預覽編輯</span>
            <span>4. 下載分享</span>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-6 p-4 rounded-lg border border-red-200 bg-red-50 text-red-700">
            {error}
          </div>
        )}

        {/* 主要內容區域 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左側：影片生成器 */}
          <div className="lg:col-span-2">
            {currentStep === 1 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <VideoGenerator />
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center py-12"
              >
                <div className="card max-w-md mx-auto">
                  <div className="animate-pulse-slow mb-4">
                    <div className="w-16 h-16 bg-primary-600 rounded-full mx-auto flex items-center justify-center">
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">正在製作您的影片</h3>
                  <p className="text-gray-600 mb-4">
                    {progress === null
                      ? '準備中，請稍候...'
                      : '影片在你的瀏覽器裡製作，速度看電腦效能，請不要關掉這個分頁。'}
                  </p>
                  <div
                    role="progressbar"
                    aria-label="製作進度"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress ?? undefined}
                    className="w-full bg-gray-200 rounded-full h-2"
                  >
                    <div
                      className={`bg-primary-600 h-2 rounded-full ${progress === null ? 'animate-pulse w-1/3' : ''}`}
                      style={progress === null ? undefined : { width: `${progress}%` }}
                    ></div>
                  </div>
                  {progress !== null && <p className="text-sm text-gray-500 mt-2">{progress}%</p>}
                  <button onClick={cancelGeneration} className="btn-secondary mt-4">取消</button>
                </div>
              </motion.div>
            )}

            {currentStep >= 3 && selectedProject && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <VideoPreview
                  key={selectedProject.id}
                  video={selectedProject}
                  onReuse={() => reuseProject(selectedProject)}
                  onDownloaded={() => setCurrentStep(4)}
                />
              </motion.div>
            )}
          </div>

          {/* 右側：專案庫 */}
          <div className="lg:col-span-1">
            <ProjectLibrary 
              projects={projects}
              selectedProject={selectedProject}
              onSelectProject={selectProject}
              onDeleteProject={deleteProject}
            />
          </div>
        </div>

        {/* 範例提示詞 */}
        {currentStep === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-12"
          >
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">💡 提示詞範例</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    title: '科幻冒險',
                    description: '一艘太空船在星際間航行，船員們發現了一個神秘的行星，充滿未知的危險和機遇。',
                    tags: ['科幻', '冒險', '太空']
                  },
                  {
                    title: '溫馨家庭',
                    description: '一個家庭在週末的下午一起做蛋糕，孩子們開心地攪拌麵糊，父母在一旁指導。',
                    tags: ['溫馨', '家庭', '日常']
                  },
                  {
                    title: '奇幻世界',
                    description: '一個年輕的魔法師在古老的森林中學習法術，周圍有發光的精靈和神秘的符文。',
                    tags: ['奇幻', '魔法', '森林']
                  },
                  {
                    title: '城市夜景',
                    description: '現代化城市的夜晚，霓虹燈閃爍，車流如織，展現都市的繁華與活力。',
                    tags: ['城市', '夜景', '現代']
                  },
                  {
                    title: '自然風光',
                    description: '清晨的湖面波光粼粼，遠處山巒層疊，鳥兒在天空中自由飛翔。',
                    tags: ['自然', '風景', '寧靜']
                  },
                  {
                    title: '動作場景',
                    description: '兩位武術高手在雨中的街道上對決，動作流暢，充滿張力和美感。',
                    tags: ['動作', '武術', '雨夜']
                  }
                ].map((example, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => {
                      applyExample(example.description)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="p-4 text-left border border-gray-200 rounded-lg hover:border-primary-300 transition-colors cursor-pointer"
                  >
                    <h4 className="font-medium mb-2">{example.title}</h4>
                    <p className="text-sm text-gray-600 mb-3">{example.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {example.tags.map((tag, tagIndex) => (
                        <span key={tagIndex} className="px-2 py-1 bg-gray-100 text-xs rounded-full text-gray-600">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  )
} 