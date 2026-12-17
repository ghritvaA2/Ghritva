@echo off
setlocal
cd /d "%~dp0"
title Ghritva Store
echo Ghritva Store - http://localhost:4173/
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22.13 or later to run the store.
  goto failed
)
node -e "fetch('http://127.0.0.1:4173/api/health',{signal:AbortSignal.timeout(1200)}).then(r=>r.json()).then(d=>process.exit(d.ok?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://localhost:4173/"
  exit /b 0
)
if not exist "node_modules\vite\package.json" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run build
if errorlevel 1 goto failed
echo Keep this window open. Press Ctrl+C to stop the store.
set "GHRITVA_OPEN_BROWSER=1"
call npm.cmd start
if not errorlevel 1 exit /b 0
:failed
echo The store could not start. Check the message above.
pause
exit /b 1
