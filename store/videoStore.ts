import { create } from 'zustand'
import { VideoProject, VideoSettings } from '@/types/video'
import { projectName } from '@/lib/storyboard'
import { RenderCancelled, renderLocalVideo } from '@/lib/localRenderer'
import { loadProjects, removeProject, saveProject } from '@/lib/projectDb'

interface Draft {
  description: string
  keywords: string[]
  settings?: VideoSettings
}

interface VideoStore {
  // 狀態
  projects: VideoProject[]
  selectedProject: VideoProject | null
  isGenerating: boolean
  progress: number | null // 0-100；null 表示不知道進度（外部服務）
  error: string | null
  currentStep: number
  draft: Draft | null // 要帶回表單的內容

  // 操作
  loadLibrary: () => Promise<void>
  updateProject: (id: string, updates: Partial<VideoProject>) => void
  deleteProject: (id: string) => void
  selectProject: (project: VideoProject) => void
  setCurrentStep: (step: number) => void
  useExample: (description: string) => void
  reuseProject: (project: VideoProject) => void

  // 生成新專案
  generateProject: (description: string, settings: VideoSettings, keywords: string[]) => Promise<void>
  cancelGeneration: () => void
}

type RemoteResult = Pick<VideoProject, 'videoUrl' | 'thumbnailUrl' | 'duration' | 'fileSize'>

const POLL_INTERVAL = 5000
const MAX_POLLS = 60 // 最多輪詢 5 分鐘

let controller: AbortController | null = null

async function generationMode(signal: AbortSignal): Promise<'api' | 'local'> {
  const response = await fetch('/api/generate', { signal })
  if (!response.ok) throw new Error(`伺服器錯誤: ${response.status}`)
  return (await response.json()).mode
}

async function generateRemotely(description: string, settings: VideoSettings, signal: AbortSignal): Promise<RemoteResult> {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description, settings }),
    signal,
  })
  let result = await response.json()
  if (!response.ok) throw new Error(result.error || `API 錯誤: ${response.status}`)

  for (let i = 0; result.status === 'processing' && i < MAX_POLLS; i++) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL))
    const poll = await fetch(`/api/generate?id=${encodeURIComponent(result.id)}`, { signal })
    if (!poll.ok) throw new Error(`狀態檢查錯誤: ${poll.status}`)
    result = await poll.json()
  }
  if (result.status !== 'completed') throw new Error(result.error || '影片生成失敗或超時')

  const videoUrl = result.videoUrl || result.output?.video_url
  if (!videoUrl) throw new Error('AI 影片服務沒有回傳影片')
  return {
    videoUrl,
    thumbnailUrl: result.thumbnailUrl || result.output?.thumbnail_url,
    duration: result.duration || result.output?.duration || settings.duration,
    fileSize: result.fileSize || result.output?.file_size,
  }
}

// 上傳的檔案只在這次製作時使用，不存進影片庫
function withoutFiles(settings: VideoSettings): VideoSettings {
  const { referenceImages, customAudio, ...rest } = settings
  return rest
}

export const useVideoStore = create<VideoStore>((set, get) => ({
  // 初始狀態
  projects: [],
  selectedProject: null,
  isGenerating: false,
  progress: null,
  error: null,
  currentStep: 1,
  draft: null,

  loadLibrary: async () => {
    try {
      const stored = await loadProjects()
      const projects = stored.map(({ videoBlob, ...project }) => ({
        ...project,
        videoUrl: videoBlob ? URL.createObjectURL(videoBlob) : project.videoUrl,
      }))
      const known = new Set(get().projects.map((project) => project.id))
      set((state) => ({
        projects: [...state.projects, ...projects.filter((project) => !known.has(project.id))]
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      }))
    } catch (error) {
      console.error('讀取影片庫失敗:', error)
      set({ error: '讀不到之前的影片庫，這次做的影片請記得下載' })
    }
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
    const project = get().projects.find((item) => item.id === id)
    if (project?.videoUrl?.startsWith('blob:')) URL.revokeObjectURL(project.videoUrl)
    removeProject(id).catch((error) => console.error('刪除影片失敗:', error))
    set((state) => ({
      projects: state.projects.filter(item => item.id !== id),
      selectedProject: state.selectedProject?.id === id ? null : state.selectedProject,
      currentStep: state.selectedProject?.id === id && !state.isGenerating ? 1 : state.currentStep,
    }))
  },

  selectProject: (project) => {
    // 製作中就留在進度畫面，不要讓人找不到取消按鈕
    if (get().isGenerating) return
    set({ selectedProject: project, currentStep: 3, error: null })
  },

  setCurrentStep: (step) => {
    if (get().isGenerating) return
    set({ currentStep: step })
  },

  useExample: (description) => set({ draft: { description, keywords: [] } }),

  reuseProject: (project) => {
    if (get().isGenerating) return
    const { description, keywords, settings } = project
    set({ draft: { description, keywords, settings }, currentStep: 1, error: null })
  },

  cancelGeneration: () => controller?.abort(),

  generateProject: async (description, settings, keywords) => {
    if (get().isGenerating) return
    controller = new AbortController()
    const { signal } = controller
    set({
      isGenerating: true, progress: null, error: null, currentStep: 2,
      draft: { description, keywords, settings }, // 失敗或取消後表單內容還在
    })

    const base: VideoProject = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      name: projectName(description),
      description,
      keywords,
      settings: withoutFiles(settings),
      status: 'completed',
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    try {
      let project: VideoProject
      let videoBlob: Blob | undefined
      if (await generationMode(signal) === 'local') {
        const result = await renderLocalVideo(description, settings, (progress) => set({ progress }), signal)
        videoBlob = result.blob
        project = {
          ...base,
          videoUrl: URL.createObjectURL(videoBlob),
          thumbnailUrl: result.thumbnail,
          mimeType: videoBlob.type,
          duration: settings.duration,
          fileSize: videoBlob.size,
        }
      } else {
        project = { ...base, ...await generateRemotely(description, withoutFiles(settings), signal) }
      }

      set((state) => ({
        projects: [project, ...state.projects], selectedProject: project,
        isGenerating: false, currentStep: 3, draft: null,
      }))
      const { videoUrl, ...rest } = project
      await saveProject(videoBlob ? { ...rest, videoBlob } : project).catch((error) => {
        console.error('儲存影片失敗:', error)
        set({ error: '影片做好了，但瀏覽器空間不足或不允許儲存，重新整理後會消失，請先下載' })
      })
    } catch (error) {
      const cancelled = signal.aborted || error instanceof RenderCancelled
      if (!cancelled) console.error('生成影片時發生錯誤:', error)
      set({
        isGenerating: false, currentStep: 1,
        error: cancelled ? null : `影片生成失敗：${error instanceof Error ? error.message : '請重試'}`,
      })
    } finally {
      controller = null
    }
  }
}))
