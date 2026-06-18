FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV FLUTTER_HOME=/opt/flutter
ENV ANDROID_HOME=/opt/android-sdk
ENV ANDROID_SDK_ROOT=/opt/android-sdk
ENV PATH="${FLUTTER_HOME}/bin:${FLUTTER_HOME}/bin/cache/dart-sdk/bin:${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools:${PATH}"

# System deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl git unzip openjdk-17-jdk-headless \
    libglu1-mesa libstdc++6 clang cmake ninja-build pkg-config \
    && rm -rf /var/lib/apt/lists/*

# Flutter SDK (stable)
RUN git clone https://github.com/flutter/flutter.git --depth 1 -b stable ${FLUTTER_HOME} \
    && flutter precache --android \
    && flutter config --no-analytics \
    && dart --version && flutter --version

# Android SDK cmdline-tools
RUN mkdir -p ${ANDROID_HOME}/cmdline-tools \
    && curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/cmdline-tools.zip \
    && unzip -q /tmp/cmdline-tools.zip -d ${ANDROID_HOME}/cmdline-tools \
    && mv ${ANDROID_HOME}/cmdline-tools/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest \
    && rm /tmp/cmdline-tools.zip

# Accept licenses + install build tools
RUN yes | sdkmanager --licenses > /dev/null 2>&1 || true \
    && sdkmanager "platforms;android-34" "build-tools;34.0.0" > /dev/null 2>&1

WORKDIR /app
RUN mkdir -p /app/input /app/output

COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

ENTRYPOINT ["/app/entrypoint.sh"]
