#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
v=$(realpath "$1")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/runtime"
cp -r tests "$tmp/runtime/"
ln -s "$v/assets" "$tmp/runtime/assets"
(cd "$tmp/runtime";node --test tests/*.test.mjs;node tests/future15.mjs)
for origin in "$PWD" "$v";do
 pkg=com.timontools.productioncalendar.kz
 dir=$origin/src/${pkg//.//}
 classes=$(mktemp -d "$tmp/XXXXXX")
 cases="QueueTest FairQueueTest NbkTest"
 if [[ "$origin" == "$PWD" ]];then cases="$cases PolicyTest Release16Test";fi
 files=(play/NetworkTest.java)
 for t in $cases;do files+=("tests/$t.java");done
 java -m jdk.compiler/com.sun.tools.javac.Main -d "$classes" "$dir"/{Policy,ReminderQueue,Nbk}.java "${files[@]}"
 for t in $cases NetworkTest;do java -cp "$classes" "$pkg.$t";done
done
node play/bridge.mjs "$v"
java play/Parse.java "$v"/src/com/timontools/productioncalendar/kz/*.java
for file in "$v"/assets/*.{js,mjs};do node --check "$file";done
