@echo off
REM Local preview: serves this folder at http://localhost:8000/
REM Needs Python 3 (https://www.python.org/). Close this window to stop.
cd /d "%~dp0"
echo Open http://localhost:8000/ in your browser. (Ctrl+C to stop)
start "" http://localhost:8000/
python -m http.server 8000
if errorlevel 1 py -m http.server 8000
pause
