@echo off
REM Runs the mail agent (used by Task Scheduler). Output goes to logs\
cd /d "%~dp0.."
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" run_agent.py %*
) else (
  python run_agent.py %*
)
