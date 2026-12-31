#!/usr/bin/env bash
# Build only. The calling environment owns signing.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to Android SDK}"
tools="$ANDROID_HOME/build-tools/35.0.0"
jar="$ANDROID_HOME/platforms/android-35/android.jar"
mkdir -p out
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/classes" "$tmp/dex" "$tmp/generated"
"$tools/aapt2" compile --dir res -o "$tmp/resources.zip"
"$tools/aapt2" link --java "$tmp/generated" -o "$tmp/base.apk" -I "$jar" --manifest AndroidManifest.xml -A assets "$tmp/resources.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -classpath "$jar" -d "$tmp/classes" $(find src "$tmp/generated" -name '*.java')
"$tools/d8" --min-api 26 --lib "$jar" --output "$tmp/dex" $(find "$tmp/classes" -name '*.class')
(cd "$tmp/dex" && zip -q -0 "$tmp/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$tmp/base.apk" out/calendar-unsigned.apk
"$tools/zipalign" -c 4 out/calendar-unsigned.apk
"$tools/aapt2" dump badging out/calendar-unsigned.apk
sha256sum out/calendar-unsigned.apk
