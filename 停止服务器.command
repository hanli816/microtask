#!/bin/bash

# 获取脚本所在目录
cd "$(dirname "$0")"

# 检查是否有保存的进程ID
if [ -f "logs/server.pid" ]; then
    SERVER_PID=$(cat logs/server.pid)
    
    # 检查进程是否还在运行
    if ps -p $SERVER_PID > /dev/null 2>&1; then
        kill $SERVER_PID
        rm logs/server.pid
        osascript -e 'display dialog "✅ 服务器已停止" buttons {"确定"} default button 1'
    else
        rm logs/server.pid
        osascript -e 'display dialog "⚠️  服务器未在运行" buttons {"确定"} default button 1'
    fi
else
    # 尝试通过端口查找并停止
    PID=$(lsof -ti:5173)
    if [ ! -z "$PID" ]; then
        kill $PID
        osascript -e 'display dialog "✅ 服务器已停止" buttons {"确定"} default button 1'
    else
        osascript -e 'display dialog "⚠️  未找到运行中的服务器" buttons {"确定"} default button 1'
    fi
fi
