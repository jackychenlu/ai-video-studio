// 影片庫存在瀏覽器的 IndexedDB，重新整理後還在；影片檔案不會離開這台電腦。
import type { VideoProject } from '@/types/video'

const DB_NAME = 'ai-video-studio'
const STORE = 'projects'

export interface StoredProject extends Omit<VideoProject, 'videoUrl'> {
    videoUrl?: string
    videoBlob?: Blob
}

function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1)
        request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await openDb()
    try {
        return await new Promise<T>((resolve, reject) => {
            const transaction = db.transaction(STORE, mode)
            const request = action(transaction.objectStore(STORE))
            transaction.oncomplete = () => resolve(request.result)
            transaction.onerror = () => reject(transaction.error)
            transaction.onabort = () => reject(transaction.error)
        })
    } finally {
        db.close()
    }
}

export const saveProject = (project: StoredProject) => run('readwrite', (store) => store.put(project))
export const removeProject = (id: string) => run('readwrite', (store) => store.delete(id))
export const loadProjects = () => run<StoredProject[]>('readonly', (store) => store.getAll())
