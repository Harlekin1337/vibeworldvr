@echo off
rem Starts the room. Keep this window open while you are in it.
rem A Chrome profile of its own in the folder "browser", so that graphics acceleration and headset are surely on.
title VibeWorldVR
cd /d "%~dp0"
if not exist server.mjs (echo The other files are missing. Please extract the whole ZIP file first, then start this file from the extracted folder. & pause & exit /b 1)
where node >nul 2>nul || (echo Node.js is missing on this PC. Please install version 20.11 or newer from https://nodejs.org & pause & exit /b 1)
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
rem Straight into the headset through Virtual Desktop, without SteamVR, if it is installed. Applies to this window only.
set "VDXR=%ProgramFiles%\Virtual Desktop Streamer\OpenXR\virtualdesktop-openxr.json"
if exist "%VDXR%" set "XR_RUNTIME_JSON=%VDXR%"
if exist "%CHROME%" (start "" "%CHROME%" --user-data-dir="%~dp0browser" --no-first-run --no-default-browser-check --app=http://localhost:4880) else (start "" http://localhost:4880)
rem Your AI answers inside the rooms if there is a file agent-an.txt. It gets a window of its own in the taskbar, closing it ends only the answers.
if exist agent-an.txt start "AI in the room" /min cmd /c "node agent.mjs & if errorlevel 1 pause"
node server.mjs
if errorlevel 1 pause
