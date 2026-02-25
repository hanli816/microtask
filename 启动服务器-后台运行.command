#!/bin/bash

# 获取脚本所在目录
cd "$(dirname "$0")"

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    osascript -e 'display dialog "❌ 错误：未检测到 Node.js\n\n请先安装 Node.js：https://nodejs.org/" buttons {"确定"} default button 1'
    exit 1
fi

# 检查依赖是否安装
if [ ! -d "node_modules" ]; then
    osascript -e 'display dialog "📦 正在安装依赖，请稍候..." buttons {"确定"} default button 1'
    npm install
    if [ $? -ne 0 ]; then
        osascript -e 'display dialog "❌ 依赖安装失败" buttons {"确定"} default button 1'
        exit 1
    fi
fi

# 检查服务器是否已经在运行
if lsof -ti:5173 > /dev/null 2>&1; then
    osascript -e 'display dialog "⚠️  服务器已经在运行中！\n\n访问地址：http://localhost:5173" buttons {"确定"} default button 1'
    exit 0
fi

# 创建日志目录
mkdir -p logs

# 在后台启动开发服务器
nohup npm run dev > logs/server.log 2>&1 &
SERVER_PID=$!

# 保存进程ID到文件，方便后续停止
echo $SERVER_PID > logs/server.pid

# 等待几秒确保服务器启动
sleep 3

# 检查服务器是否成功启动
if ps -p $SERVER_PID > /dev/null; then
    osascript -e 'display dialog "✅ 服务器已启动！\n\n📝 访问地址：http://localhost:5173\n\n💡 提示：服务器在后台运行，你可以关闭此窗口。\n\n要停止服务器，请运行「停止服务器.command」" buttons {"打开浏览器","确定"} default button 1'
    
    # 如果用户点击"打开浏览器"
    if [ $? -eq 0 ]; then
        open http://localhost:5173
    fi
else
    osascript -e 'display dialog "❌ 服务器启动失败\n\n请查看 logs/server.log 文件查看错误信息" buttons {"确定"} default button 1'
    exit 1
fi
