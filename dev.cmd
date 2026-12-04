@echo off
setlocal

set "SUXILAN_NODE=node"
where node >nul 2>&1
if not errorlevel 1 goto :run

set "SUXILAN_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%SUXILAN_NODE%" goto :run

echo [Suxilan] Node.js was not found.
echo Install Node.js LTS from https://nodejs.org/ and reopen PowerShell.
exit /b 1

:run
set "ASTRO_TELEMETRY_DISABLED=1"
if not exist "%~dp0node_modules\astro\bin\astro.mjs" (
  echo [Suxilan] Project dependencies are missing. Run npm install after installing Node.js.
  exit /b 1
)

cd /d "%~dp0"
"%SUXILAN_NODE%" node_modules\astro\bin\astro.mjs dev --host 127.0.0.1 %*
