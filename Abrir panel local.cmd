@echo off
cd /d "%~dp0"
curl.exe --silent --fail http://127.0.0.1:8764/panel.webmanifest >nul 2>nul
if errorlevel 1 (
  start "Servidor local del panel CEA" /min python -m http.server 8764 --bind 127.0.0.1
  timeout /t 2 /nobreak >nul
)
if /i "%~1"=="docente" goto ventana
if /i "%~1"=="director" goto ventana
start "" "http://127.0.0.1:8764/panel.html#admin"
exit /b

:ventana
set "cea_edge=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%cea_edge%" set "cea_edge=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%cea_edge%" (
  echo No se encontro Microsoft Edge.
  pause
  exit /b 1
)
start "" "%cea_edge%" --app="http://127.0.0.1:8764/panel.html?rol=%~1&acceso=escritorio#admin"
