#!/usr/bin/env bash
# Build Play only. No keys, signing, network or automatic downloads.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set Android SDK path}"
: "${BUNDLETOOL:?Set path to bundletool-all-1.18.2.jar}"
tools="$ANDROID_HOME/build-tools/36.0.0"
jar="$ANDROID_HOME/platforms/android-36/android.jar"
for item in "$tools/aapt2" "$tools/d8" "$jar" "$BUNDLETOOL";do
 [[ -f "$item" ]] || { echo "Missing: $item" >&2; exit 2; }
done
out="$PWD/out/play-21"
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/play"
cp -R AndroidManifest.xml src res assets "$tmp/play/"
python3 play/audit.py "$tmp/play"
mkdir -p "$tmp/classes" "$tmp/generated" "$tmp/base/manifest" "$tmp/base/dex"
"$tools/aapt2" compile --dir "$tmp/play/res" -o "$tmp/resources.zip"
"$tools/aapt2" link --proto-format --java "$tmp/generated" -o "$tmp/linked.zip" -I "$jar" --manifest "$tmp/play/AndroidManifest.xml" -A "$tmp/play/assets" "$tmp/resources.zip"
unzip -q "$tmp/linked.zip" -d "$tmp/base"
mv "$tmp/base/AndroidManifest.xml" "$tmp/base/manifest/"
mapfile -d '' sources < <(find "$tmp/play/src" "$tmp/generated" -name '*.java' -print0)
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$tools/core-lambda-stubs.jar:$jar" -d "$tmp/classes" "${sources[@]}"
mapfile -d '' classes < <(find "$tmp/classes" -name '*.class' -print0)
"$tools/d8" --min-api 26 --lib "$jar" --output "$tmp/base/dex" "${classes[@]}"
(cd "$tmp/base";zip -qXr "$tmp/base.zip" .)
java -jar "$BUNDLETOOL" build-bundle --modules="$tmp/base.zip" --output="$tmp/unsigned.aab"
java -jar "$BUNDLETOOL" validate --bundle="$tmp/unsigned.aab"
java -jar "$BUNDLETOOL" dump manifest --bundle="$tmp/unsigned.aab" --module=base > "$tmp/manifest.xml"
python3 play/audit.py "$tmp/play" "$tmp/unsigned.aab" "$tmp/manifest.xml"
cp "$tmp/manifest.xml" "$out/"
cp "$tmp/unsigned.aab" "$out/production-calendar-1.3.3-play-unsigned.aab"
sha256sum "$out"/*
