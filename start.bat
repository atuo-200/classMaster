@echo off
echo 启动班级积分管理系统...

echo 启动后端服务...
cd backend
start python app.py

echo 等待后端启动...
timeout /t 3 /nobreak > nul

echo 启动前端服务...
cd ../frontend
start npm start

echo 系统启动完成！
echo 后端地址: http://localhost:5000
echo 前端地址: http://localhost:3000
pause 