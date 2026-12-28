@echo off
cd /d "%~dp0"
echo Starting Purusharth Studio Prototype at http://localhost:4173 ...
start "" http://localhost:4173
python -m http.server 4173
