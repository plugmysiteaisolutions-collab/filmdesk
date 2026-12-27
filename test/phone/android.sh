set -eu
. test/phone/watch.sh
shot() { adb exec-out screencap -p > "$1" || true; }
adb reverse tcp:4330 tcp:4330
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c; adb shell am start -W -n com.getfilmdesk.app/.MainActivity
ok=0; watch || ok=1
adb logcat -d > out/log.txt || true; adb shell 'ls -l /sdcard/Movies/GetFilmdesk /sdcard/Pictures/GetFilmdesk' | tee out/files.txt || true
adb pull /sdcard/Movies/GetFilmdesk out/films || true; adb pull /sdcard/Pictures/GetFilmdesk out/pictures || true
grep -E 'Capacitor/Console|chromium.*(ERROR|error)|FATAL' out/log.txt | tail -20 | cut -c1-300 || true
for f in out/films/*.mp4; do ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames -of compact "$f"; done || true
npx tsx test/phone/sheet.ts || true
exit $ok
