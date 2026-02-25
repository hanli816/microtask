#!/bin/bash

# 获取脚本所在目录
cd "$(dirname "$0")"

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "❌ 错误：未检测到 Node.js"
    echo "请先安装 Node.js：https://nodejs.org/"
    read -p "按回车键退出..."
    exit 1
fi

# 检查依赖是否安装
if [ ! -d "node_modules" ]; then
    echo "📦 正在安装依赖..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ 依赖安装失败"
        read -p "按回车键退出..."
        exit 1
    fi
fi

# 启动开发服务器
echo "🚀 正在启动开发服务器..."
echo "📝 服务器启动后，请在浏览器中访问：http://localhost:5173"
echo "⚠️  关闭此窗口将停止服务器"
echo ""
npm run dev
