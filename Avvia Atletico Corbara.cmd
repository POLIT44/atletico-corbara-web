@echo off
cd /d "%~dp0"
echo Atletico Corbara - http://127.0.0.1:5174/
echo Lascia aperta questa finestra durante la visita. Premi Ctrl+C per fermare il sito.
call npm.cmd run dev -- --open
if errorlevel 1 pause
