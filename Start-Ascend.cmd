@echo off
cd /d "%~dp0"
python -c "import fastapi, sqlalchemy, dotenv, bcrypt, jwt, uvicorn, httpx, tzdata" >nul 2>&1
if not errorlevel 1 (
  python start.py
  goto end
)
if not exist .venv\Scripts\python.exe (
  python -m venv .venv
  if errorlevel 1 goto end
)
.venv\Scripts\python.exe -c "import fastapi, sqlalchemy, dotenv, bcrypt, jwt, uvicorn, httpx, tzdata" >nul 2>&1
if errorlevel 1 (
  .venv\Scripts\python.exe -m pip install -r backend\requirements.txt
  if errorlevel 1 goto end
)
.venv\Scripts\python.exe start.py
:end
if errorlevel 1 pause
