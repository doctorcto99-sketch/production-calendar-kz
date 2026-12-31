#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --test tests/*.test.mjs
node tests/future15.mjs
node play/bridge.mjs .
python3 play/audit.py .
d=src/com/timontools/productioncalendar/kz
java play/Parse.java "$d"/*.java
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
java -m jdk.compiler/com.sun.tools.javac.Main -d "$tmp" "$d"/{Policy,ReminderQueue,Nbk}.java tests/{QueueTest,FairQueueTest,NbkTest}.java play/NetworkTest.java
for t in QueueTest FairQueueTest NbkTest NetworkTest;do java -cp "$tmp" "com.timontools.productioncalendar.kz.$t";done
node tests/correction18.mjs
node tests/entry19.mjs
for fixture in manual off multi multiPlus;do node tests/entry19.mjs assets "$fixture";done
for fixture in 0 10 49.99 50 75 zero rest salary missing manual off holidayRest split;do node tests/entry20.mjs assets "$fixture";done
for fixture in partial only blank adjacent plan;do node tests/entry21.mjs assets "$fixture";done

python3 tests/privacy22.py
node tests/privacy22.mjs
