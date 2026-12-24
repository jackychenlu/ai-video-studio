'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Play, 
  Trash2, 
  Download, 
  Share2, 
  Search,
  Filter,
  Grid,
  List,
  Clock,
  FileVideo
} from 'lucide-react'
import { VideoProject } from '@/types/video'
import { downloadVideo, shareVideo } from '@/lib/download'

interface ProjectLibraryProps {
  projects: VideoProject[]
  selectedProject: VideoProject | null
  onSelectProject: (project: VideoProject) => void
  onDeleteProject: (id: string) => void
}

export default function ProjectLibrary({ 
  projects, 
  selectedProject, 
  onSelectProject, 
  onDeleteProject 
}: ProjectLibraryProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'generating' | 'failed'>('all')

  const handle = (action: (project: VideoProject) => Promise<void>, project: VideoProject) => {
    action(project).catch((error) => alert(error instanceof Error ? error.message : '發生錯誤，請稍後再試'))
  }

  const handleDelete = (project: VideoProject) => {
    if (confirm(`要刪除「${project.name}」嗎？刪除後無法復原。`)) onDeleteProject(project.id)
  }

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.keywords.some(keyword => keyword.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesFilter = filterStatus === 'all' || project.status === filterStatus
    
    return matchesSearch && matchesFilter
  })

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('zh-TW', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  const getStatusColor = (status: VideoProject['status']) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100'
      case 'generating':
        return 'text-yellow-600 bg-yellow-100'
      case 'failed':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusText = (status: VideoProject['status']) => {
    switch (status) {
      case 'completed':
        return '已完成'
      case 'generating':
        return '生成中'
      case 'failed':
        return '失敗'
      default:
        return '未知'
    }
  }

  return (
    <div className="space-y-4">
      {/* 標題和搜尋 */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">我的影片庫</h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded ${viewMode === 'grid' ? 'bg-primary-100 text-primary-600' : 'text-gray-400'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded ${viewMode === 'list' ? 'bg-primary-100 text-primary-600' : 'text-gray-400'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {/* 搜尋欄 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜尋影片..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>

          {/* 篩選器 */}
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="text-sm border border-gray-300 rounded px-2 py-1"
            >
              <option value="all">全部</option>
              <option value="completed">已完成</option>
              <option value="generating">生成中</option>
              <option value="failed">失敗</option>
            </select>
          </div>
        </div>
      </div>

      {/* 專案列表 */}
      <div className="space-y-3">
        <AnimatePresence>
          {filteredProjects.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="card text-center py-8"
            >
              <FileVideo className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">{projects.length ? '沒有符合條件的影片' : '還沒有影片專案'}</p>
              {!projects.length && <p className="text-sm text-gray-400">開始創建您的第一個影片吧！</p>}
            </motion.div>
          ) : (
            filteredProjects.map((project) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`
                  card cursor-pointer transition-all duration-200
                  ${selectedProject?.id === project.id 
                    ? 'ring-2 ring-primary-500 bg-primary-50' 
                    : 'hover:shadow-md'
                  }
                `}
                onClick={() => onSelectProject(project)}
              >
                {viewMode === 'grid' ? (
                  <div className="space-y-3">
                    {/* 縮圖 */}
                    <div className="aspect-video bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg flex items-center justify-center relative overflow-hidden">
                      {project.thumbnailUrl ? (
                        <img 
                          src={project.thumbnailUrl} 
                          alt={project.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Play className="w-8 h-8 text-gray-400" />
                      )}
                      
                      {/* 狀態標籤 */}
                      <div className="absolute top-2 right-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                          {getStatusText(project.status)}
                        </span>
                      </div>
                    </div>

                    {/* 專案資訊 */}
                    <div>
                      <h3 className="font-medium text-gray-900 truncate">{project.name}</h3>
                      <p className="text-sm text-gray-600 line-clamp-2">{project.description}</p>
                      
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center space-x-1 text-xs text-gray-500">
                          <Clock className="w-3 h-3" />
                          <span>{formatDate(project.createdAt)}</span>
                        </div>
                        
                        <div className="flex space-x-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handle(downloadVideo, project)
                            }}
                            className="p-1 text-gray-400 hover:text-primary-600"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handle(shareVideo, project)
                            }}
                            className="p-1 text-gray-400 hover:text-primary-600"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(project)
                            }}
                            className="p-1 text-gray-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center space-x-4">
                    {/* 縮圖 */}
                    <div className="w-20 h-12 bg-gradient-to-br from-gray-200 to-gray-300 rounded flex items-center justify-center flex-shrink-0">
                      {project.thumbnailUrl ? (
                        <img 
                          src={project.thumbnailUrl} 
                          alt={project.name}
                          className="w-full h-full object-cover rounded"
                        />
                      ) : (
                        <Play className="w-6 h-6 text-gray-400" />
                      )}
                    </div>

                    {/* 專案資訊 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="font-medium text-gray-900 truncate">{project.name}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                          {getStatusText(project.status)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 truncate">{project.description}</p>
                      <div className="flex items-center space-x-1 text-xs text-gray-500 mt-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatDate(project.createdAt)}</span>
                        <span>•</span>
                        <span>{project.settings.duration}秒</span>
                        <span>•</span>
                        <span>{project.settings.resolution}</span>
                      </div>
                    </div>

                    {/* 操作按鈕 */}
                    <div className="flex space-x-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handle(downloadVideo, project)
                        }}
                        className="p-2 text-gray-400 hover:text-primary-600 rounded"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handle(shareVideo, project)
                        }}
                        className="p-2 text-gray-400 hover:text-primary-600 rounded"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete(project)
                        }}
                        className="p-2 text-gray-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* 統計資訊 */}
      {projects.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>共 {projects.length} 個專案</span>
            <span>存在這個瀏覽器裡</span>
          </div>
        </div>
      )}
    </div>
  )
} 