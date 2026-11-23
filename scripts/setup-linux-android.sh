#!/usr/bin/env bash
set -euxo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends openjdk-17-jdk-headless curl unzip zip git rsync ca-certificates python3 build-essential
node --version || true
if ! command -v node >/dev/null || [[ $(node -p 'process.versions.node.split(".")[0]') -lt 22 ]]; then
 curl -fsSL https://nodejs.org/dist/v22.16.0/node-v22.16.0-linux-x64.tar.xz -o /tmp/node22.tar.xz
 mkdir -p /opt/node22
 tar -xJf /tmp/node22.tar.xz -C /opt/node22 --strip-components=1
 ln -sf /opt/node22/bin/node /usr/local/bin/node
 ln -sf /opt/node22/bin/npm /usr/local/bin/npm
 ln -sf /opt/node22/bin/npx /usr/local/bin/npx
fi
export PATH=/opt/node22/bin:$PATH
mkdir -p /opt/android-sdk/cmdline-tools
if [[ ! -x /opt/android-sdk/cmdline-tools/latest/bin/sdkmanager ]]; then
 curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/android-command-line.zip
 unzip -q /tmp/android-command-line.zip -d /opt/android-sdk/cmdline-tools
 mv /opt/android-sdk/cmdline-tools/cmdline-tools /opt/android-sdk/cmdline-tools/latest
fi
export ANDROID_HOME=/opt/android-sdk
export ANDROID_SDK_ROOT=/opt/android-sdk
yes | /opt/android-sdk/cmdline-tools/latest/bin/sdkmanager --sdk_root=/opt/android-sdk --licenses >/tmp/android-licenses.txt || true
/opt/android-sdk/cmdline-tools/latest/bin/sdkmanager --sdk_root=/opt/android-sdk "platform-tools" "platforms;android-36" "build-tools;36.0.0" "ndk;27.1.12297006" "cmake;3.22.1"
echo LINUX_ANDROID_SDK_READY
