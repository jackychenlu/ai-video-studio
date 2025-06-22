#!/bin/bash

# AI 影匠部署腳本

echo "🚀 開始部署 AI 影匠..."

# 檢查 Node.js 版本
echo "📋 檢查環境..."
node_version=$(node -v)
echo "Node.js 版本: $node_version"

# 安裝依賴
echo "📦 安裝依賴..."
npm install

# 建置專案
echo "🔨 建置專案..."
npm run build

# 檢查建置結果
if [ $? -eq 0 ]; then
    echo "✅ 建置成功！"
    echo "🎬 AI 影匠已準備就緒"
    echo "📱 您可以運行 'npm start' 來啟動生產伺服器"
else
    echo "❌ 建置失敗，請檢查錯誤訊息"
    exit 1
fi 