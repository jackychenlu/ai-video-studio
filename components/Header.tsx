'use client'

import { motion } from 'framer-motion'
import { Camera, Settings, User, Menu } from 'lucide-react'
import { useState } from 'react'

interface HeaderProps {
  onHomeClick?: () => void
}

export default function Header({ onHomeClick }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center space-x-3 cursor-pointer select-none"
            onClick={onHomeClick}
          >
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
              <Camera className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">AI 影匠</h1>
              <p className="text-xs text-gray-500">您的文字，我們的 AI</p>
            </div>
          </motion.div>

          {/* 導航選單 */}
          <nav className="hidden md:flex items-center space-x-8">
            <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
              首頁
            </a>
            <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
              範例作品
            </a>
            <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
              使用教學
            </a>
            <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
              價格方案
            </a>
          </nav>

          {/* 右側按鈕 */}
          <div className="flex items-center space-x-4">
            <button className="hidden md:flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
              <Settings className="w-5 h-5" />
              <span>設定</span>
            </button>
            
            <button className="hidden md:flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
              <User className="w-5 h-5" />
              <span>登入</span>
            </button>

            {/* 行動版選單按鈕 */}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* 行動版選單 */}
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-gray-200 py-4"
          >
            <div className="flex flex-col space-y-4">
              <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
                首頁
              </a>
              <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
                範例作品
              </a>
              <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
                使用教學
              </a>
              <a href="#" className="text-gray-700 hover:text-primary-600 transition-colors">
                價格方案
              </a>
              <div className="border-t border-gray-200 pt-4">
                <button className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors">
                  <Settings className="w-5 h-5" />
                  <span>設定</span>
                </button>
                <button className="flex items-center space-x-2 text-gray-700 hover:text-primary-600 transition-colors mt-2">
                  <User className="w-5 h-5" />
                  <span>登入</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </header>
  )
} 