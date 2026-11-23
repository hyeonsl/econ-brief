#!/usr/bin/env bash
set -euo pipefail
export PATH=/opt/node22/bin:$PATH
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export ANDROID_HOME=/opt/android-sdk
export ANDROID_SDK_ROOT=/opt/android-sdk
cd /home/econbrief-build/android
./gradlew :app:assembleRelease '-PreactNativeArchitectures=arm64-v8a,x86_64' --no-daemon --console=plain --max-workers=2
cp app/build/outputs/apk/release/app-release.apk /mnt/c/Users/gumtr/Workspace/Projects/.agent/econbrief/econbrief-standalone-universal.apk
sha256sum /mnt/c/Users/gumtr/Workspace/Projects/.agent/econbrief/econbrief-standalone-universal.apk
stat -c '%s' /mnt/c/Users/gumtr/Workspace/Projects/.agent/econbrief/econbrief-standalone-universal.apk
echo UNIVERSAL_APK_READY
