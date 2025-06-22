import { create } from 'zustand'
import { VideoProject, VideoSettings } from '@/types/video'

interface VideoStore {
  // 狀態
  projects: VideoProject[]
  selectedProject: VideoProject | null
  isGenerating: boolean
  currentStep: number

  // 操作
  addProject: (project: VideoProject) => void
  updateProject: (id: string, updates: Partial<VideoProject>) => void
  deleteProject: (id: string) => void
  selectProject: (project: VideoProject | null) => void
  setGenerating: (generating: boolean) => void
  setCurrentStep: (step: number) => void

  // 生成新專案
  generateProject: (description: string, settings: VideoSettings) => Promise<void>
}

// 輪詢任務狀態的函數
async function pollJobStatus(jobId: string, projectId: string, updateProject: (id: string, updates: Partial<VideoProject>) => void) {
  const maxAttempts = 60 // 最多輪詢 60 次（5分鐘）
  let attempts = 0

  const poll = async (): Promise<void> => {
    try {
      const response = await fetch(`/api/generate?id=${jobId}`)
      if (!response.ok) {
        throw new Error(`狀態檢查錯誤: ${response.status}`)
      }

      const result = await response.json()
      console.log(`輪詢狀態 (${attempts + 1}/${maxAttempts}):`, result)

      if (result.status === 'completed') {
        // 任務完成
        const completedProject: Partial<VideoProject> = {
          status: 'completed',
          videoUrl: result.output?.video_url,
          thumbnailUrl: result.output?.thumbnail_url,
          duration: result.output?.duration,
          fileSize: result.output?.file_size,
          updatedAt: new Date()
        }

        updateProject(projectId, completedProject)

        // 更新全局狀態
        const store = useVideoStore.getState()
        store.setGenerating(false)
        store.setCurrentStep(3)

        console.log('影片生成完成！')
        return
      } else if (result.status === 'failed') {
        // 任務失敗
        updateProject(projectId, {
          status: 'failed',
          updatedAt: new Date()
        })

        const store = useVideoStore.getState()
        store.setGenerating(false)
        store.setCurrentStep(1)

        console.error('影片生成失敗:', result.error)
        alert('影片生成失敗，請重試')
        return
      } else if (result.status === 'processing') {
        // 更新進度
        updateProject(projectId, {
          status: 'generating',
          // 可以添加進度信息
        })

        attempts++
        if (attempts >= maxAttempts) {
          // 超時
          updateProject(projectId, {
            status: 'failed',
            updatedAt: new Date()
          })

          const store = useVideoStore.getState()
          store.setGenerating(false)
          store.setCurrentStep(1)

          console.error('影片生成超時')
          alert('影片生成超時，請重試')
          return
        }

        // 繼續輪詢
        setTimeout(poll, 5000) // 每 5 秒檢查一次
      }
    } catch (error) {
      console.error('輪詢錯誤:', error)
      attempts++

      if (attempts >= maxAttempts) {
        updateProject(projectId, {
          status: 'failed',
          updatedAt: new Date()
        })

        const store = useVideoStore.getState()
        store.setGenerating(false)
        store.setCurrentStep(1)

        alert('影片生成失敗，請重試')
        return
      }

      // 繼續輪詢
      setTimeout(poll, 5000)
    }
  }

  // 開始輪詢
  await poll()
}

export const useVideoStore = create<VideoStore>((set, get) => ({
  // 初始狀態
  projects: [],
  selectedProject: null,
  isGenerating: false,
  currentStep: 1,

  // 操作實現
  addProject: (project) => {
    set((state) => ({
      projects: [project, ...state.projects]
    }))
  },

  updateProject: (id, updates) => {
    set((state) => ({
      projects: state.projects.map(project =>
        project.id === id ? { ...project, ...updates, updatedAt: new Date() } : project
      ),
      selectedProject: state.selectedProject?.id === id
        ? { ...state.selectedProject, ...updates, updatedAt: new Date() }
        : state.selectedProject
    }))
  },

  deleteProject: (id) => {
    set((state) => ({
      projects: state.projects.filter(project => project.id !== id),
      selectedProject: state.selectedProject?.id === id ? null : state.selectedProject
    }))
  },

  selectProject: (project) => {
    set({ selectedProject: project })
  },

  setGenerating: (generating) => {
    set({ isGenerating: generating })
  },

  setCurrentStep: (step) => {
    set({ currentStep: step })
  },

  // 生成新專案
  generateProject: async (description, settings) => {
    const { setGenerating, addProject, selectProject, setCurrentStep, updateProject } = get()

    // 開始生成
    setGenerating(true)
    setCurrentStep(2)

    // 創建新專案
    const newProject: VideoProject = {
      id: Date.now().toString(),
      name: `影片專案 ${Date.now()}`,
      description,
      keywords: description.split(' ').slice(0, 5), // 簡單的關鍵詞提取
      settings,
      status: 'generating',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    addProject(newProject)
    selectProject(newProject)

    try {
      // 調用 API 路由生成影片
      console.log('調用 API 路由生成影片...')
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          description,
          settings
        })
      })

      if (!response.ok) {
        throw new Error(`API 錯誤: ${response.status}`)
      }

      const result = await response.json()
      console.log('API 初始回應:', result)

      // 檢查是否為異步處理
      if (result.status === 'processing') {
        console.log('檢測到異步處理，開始輪詢狀態...')

        // 更新專案狀態
        updateProject(newProject.id, {
          status: 'generating',
          // 可以添加 jobId 到專案中
        })

        // 輪詢狀態直到完成
        await pollJobStatus(result.id, newProject.id, updateProject)
      } else {
        // 同步處理完成
        const completedProject: VideoProject = {
          ...newProject,
          status: 'completed',
          videoUrl: result.videoUrl || result.output?.video_url,
          thumbnailUrl: result.thumbnailUrl || result.output?.thumbnail_url,
          duration: settings.duration,
          fileSize: result.fileSize || result.output?.file_size || 1024 * 1024 * 5,
          updatedAt: new Date()
        }

        updateProject(completedProject.id, completedProject)
        setGenerating(false)
        setCurrentStep(3)
      }
    } catch (error) {
      console.error('生成影片時發生錯誤:', error)

      // 錯誤處理：更新專案狀態為失敗
      const failedProject: VideoProject = {
        ...newProject,
        status: 'failed',
        updatedAt: new Date()
      }

      updateProject(failedProject.id, failedProject)
      setGenerating(false)
      setCurrentStep(1) // 回到第一步

      // 可以添加錯誤提示
      alert('影片生成失敗，請重試')
    }
  }
})) 