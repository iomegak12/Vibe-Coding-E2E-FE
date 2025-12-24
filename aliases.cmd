@echo off

doskey k = taskkill /IM node.exe /F
doskey r = start npm run dev