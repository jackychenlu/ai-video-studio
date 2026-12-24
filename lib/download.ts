import type { VideoProject } from '@/types/video'
import { downloadName } from '@/lib/storyboard'

async function videoFile(project: VideoProject): Promise<File> {
    if (!project.videoUrl) throw new Error('這個專案沒有影片')
    const response = await fetch(project.videoUrl)
    if (!response.ok) throw new Error('讀不到影片檔')
    const blob = await response.blob()
    return new File([blob], downloadName(project.name, blob.type || project.mimeType), { type: blob.type })
}

export async function downloadVideo(project: VideoProject): Promise<void> {
    const file = await videoFile(project)
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// 有系統分享功能（多半是手機）就直接分享檔案，否則改成下載
export async function shareVideo(project: VideoProject): Promise<void> {
    const file = await videoFile(project)
    if (!navigator.canShare?.({ files: [file] })) return downloadVideo(project)
    try {
        await navigator.share({ files: [file], title: project.name })
    } catch (error) {
        if ((error as DOMException).name !== 'AbortError') throw error
    }
}
