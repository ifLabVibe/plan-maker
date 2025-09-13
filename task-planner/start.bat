@echo off

:: 检查Node.js是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Node.js未安装，请先安装Node.js
    pause
    exit /b 1
)

:: 检查MongoDB是否安装
where mongod >nul 2>nul
if %errorlevel% neq 0 (
    echo 启动MongoDB...
    start "" mongod --dbpath %USERPROFILE%\mongodb-data
) else (
    echo MongoDB未安装，请先安装MongoDB
    pause
    exit /b 1
)

:: 进入后端目录并安装依赖
echo 安装后端依赖...
cd backend
npm install

:: 启动后端服务
echo 启动后端服务...
start "" node server.js

:: 等待后端启动
timeout /t 5 /nobreak >nul

:: 打开浏览器访问前端
echo 启动前端页面...
start http://localhost:3001

echo 项目已启动，访问 http://localhost:3001
echo 关闭所有窗口以停止服务
pause