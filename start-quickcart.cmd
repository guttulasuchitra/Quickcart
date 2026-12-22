@echo off
setlocal
cd /d "%~dp0"
if not defined QUICKCART_BACKEND set "QUICKCART_BACKEND=C:\MobileTraining\quickCart\quickCart"
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "PATH=%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%PATH%"
if not exist "%QUICKCART_BACKEND%\pom.xml" (
  echo Set QUICKCART_BACKEND to the folder containing the Spring Boot pom.xml.
  exit /b 1
)
if not exist "%ANDROID_HOME%\platform-tools\adb.exe" (
  echo Set ANDROID_HOME to your Android SDK directory.
  exit /b 1
)
curl.exe -s --max-time 3 -o NUL -w "%%{http_code}" http://127.0.0.1:8081/api/products | findstr /x "401 403 200" >nul
if errorlevel 1 (
  start "QuickCart backend" /D "%QUICKCART_BACKEND%" powershell.exe -NoProfile -NoExit -Command "if (!$env:QUICKCART_JWT_SECRET) { $key=New-Object byte[] 64; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($key); $env:QUICKCART_JWT_SECRET=[Convert]::ToBase64String($key) }; mvn spring-boot:run"
  echo Waiting for Spring Boot...
  powershell.exe -NoProfile -Command "for($i=0;$i -lt 60;$i++){if((curl.exe -s --max-time 2 -o NUL -w '%%{http_code}' http://127.0.0.1:8081/api/products) -in '401','403','200'){exit 0}; Start-Sleep 1}; exit 1"
  if errorlevel 1 (
    echo Check the QuickCart backend window for startup errors.
    exit /b 1
  )
)
adb -e get-state >nul 2>&1
if errorlevel 1 (
  start "" "%ANDROID_HOME%\emulator\emulator.exe" -avd Pixel_7_Pro
  echo Waiting for Pixel_7_Pro...
  powershell.exe -NoProfile -Command "for($i=0;$i -lt 120;$i++){if((adb -e shell getprop sys.boot_completed 2>$null) -eq '1'){exit 0}; Start-Sleep 1}; exit 1"
  if errorlevel 1 exit /b 1
)
adb -e reverse tcp:8081 tcp:8081 || exit /b 1
adb -e reverse tcp:8082 tcp:8082 || exit /b 1
curl.exe -s --max-time 3 http://127.0.0.1:8082/status | findstr /c:"packager-status:running" >nul
if errorlevel 1 (
  call npx.cmd expo start --localhost --clear --port 8082 --android
) else (
  adb -e shell am start -W -a android.intent.action.VIEW -d exp://127.0.0.1:8082?__expo_disable_fab=1 host.exp.exponent
)
