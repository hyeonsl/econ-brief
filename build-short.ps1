$ErrorActionPreference='Stop'
$src='C:\Users\gumtr\Workspace\Projects\.agent\econbrief'
$dst='C:\eb'
New-Item -ItemType Directory -Path $dst -Force | Out-Null
& robocopy $src $dst /E /XD node_modules android dist .expo .git /XF probe.ps1 android-env.ps1 launch-emulator.ps1 inspect-bis.cjs /NFL /NDL /NJH /NJS /NC /NS
if($LASTEXITCODE -ge 8){throw 'Robocopy failed: '+$LASTEXITCODE}
Set-Location $dst
& npm.cmd ci
if($LASTEXITCODE -ne 0){throw 'npm ci failed'}
$env:ANDROID_HOME=Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
& npx.cmd expo run:android --device emulator-5554
if($LASTEXITCODE -ne 0){throw 'Android build failed'}
$apk='C:\eb\android\app\build\outputs\apk\debug\app-debug.apk'
if(Test-Path $apk){Copy-Item $apk (Join-Path $src 'econbrief-debug.apk') -Force; Write-Output "APK_READY $src\econbrief-debug.apk"}
