#!/usr/bin/env bash
# Läuft im Emulator-Schritt der CI: Netz aus, Mess-App (Fassung „hart“) installieren, messen, Ergebnis und Protokoll holen.
set -euo pipefail
aus=work/mlkit; mkdir -p "$aus"
adb shell svc wifi disable || true
adb shell svc data disable || true
adb shell cmd connectivity airplane-mode enable || true
adb shell settings get global airplane_mode_on > "$aus/flugmodus.txt" || true
apk=tools/mlkit-messung/messung/build/outputs/apk
adb install -r "$apk/hart/debug/messung-hart-debug.apk"
adb install -r "$apk/androidTest/hart/debug/messung-hart-debug-androidTest.apk"
adb shell dumpsys package de.familyprojekt.mlkitmessung > "$aus/paket.txt"
adb logcat -c
adb shell am instrument -w -r de.familyprojekt.mlkitmessung.test/androidx.test.runner.AndroidJUnitRunner | tee "$aus/instrument.txt"
adb logcat -d > "$aus/logcat.txt" || true
adb pull /sdcard/Android/data/de.familyprojekt.mlkitmessung/files/mlkit.json "$aus/mlkit.json"
grep -q "OK (1 test)" "$aus/instrument.txt"
