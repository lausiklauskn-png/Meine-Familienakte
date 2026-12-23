#!/bin/sh
# Freie Fenster am Emulator einschalten (Android liest den Schalter nur beim Start) – für FensterRaenderProductTest.
set -e
adb shell settings put global enable_freeform_support 1
adb shell settings put global force_resizable_activities 1
adb reboot
adb wait-for-device
i=0
until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do i=$((i + 1)); [ "$i" -lt 90 ] || { echo "Emulator startet nicht neu"; exit 1; }; sleep 2; done
adb shell input keyevent 82 || true
adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0; adb shell settings put global animator_duration_scale 0
echo "Freie Fenster an: $(adb shell settings get global enable_freeform_support)"
