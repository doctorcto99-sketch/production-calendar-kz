#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
v=$(realpath "$1")
out=$(realpath -m "$2")
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
(cd "$v";zip -qr "$tmp/assets.zip" assets)
export CHROME=${CHROME:-/usr/bin/chromium}
for test in play/ui.py tests/{rates13,cycles16,pay15,guide16,theme9,gestures13}.py;do
 echo "$test"
 python3 "$test" "$tmp/assets.zip" "$out"
done
python3 play/upgrade.py . "$tmp/assets.zip" 1.2.1
