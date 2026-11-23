#!/usr/bin/env bash
set -euxo pipefail
export PATH=/opt/node22/bin:$PATH
export ANDROID_HOME=/opt/android-sdk
export ANDROID_SDK_ROOT=/opt/android-sdk
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
mkdir -p /home/econbrief-build
cd /home/econbrief-build
rsync -a --delete --exclude node_modules --exclude android --exclude dist --exclude .git --exclude '.env*' --exclude '.expo' --exclude 'qa-*' --exclude 'qa_*' --exclude 'econbrief-debug.apk' --exclude '*-debug.apk' --exclude 'setup-linux-android.sh' --exclude 'build-linux-apk.sh' /mnt/c/Users/gumtr/Workspace/Projects/.agent/econbrief/ ./
npm ci --no-audit --no-fund
npx expo prebuild --platform android --no-install
printf 'sdk.dir=/opt/android-sdk\n' > android/local.properties
echo LINUX_PREBUILD_READY
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon --console=plain --max-workers=2
echo LINUX_RELEASE_READY
find app/build/outputs/apk -type f -name '*.apk' -printf '%p %s bytes\n'
