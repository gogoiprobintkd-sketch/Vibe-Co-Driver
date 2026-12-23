@echo off
rem Starts Godaam so a phone on the same Wi-Fi can open it.
rem Windows may ask to allow access: choose "Private networks" only.
set HOST=0.0.0.0
node server.js
