set -eu
. test/phone/watch.sh
# Any of these can hang on a busy computer, so each has a limit in seconds, and the log says where the time went.
for_at_most() { perl -e '$s = shift; $p = fork; if (!$p) { setpgrp; exec @ARGV } $SIG{ALRM} = sub { kill 9, -$p; exit 1 }; alarm $s; waitpid $p, 0; exit($? >> 8)' "$@"; }
said() { echo "$(date -u +%H:%M:%S) $*"; }
shot() { for_at_most 60 xcrun simctl io booted screenshot "$1" > /dev/null 2>&1 || said "no picture for $1"; }
phone=$(xcrun simctl list devices available | grep -E 'iPhone [0-9]+ Pro \(' | tail -1 | tee /dev/stderr | grep -oE '[0-9A-F-]{36}')
said starting the phone; xcrun simctl boot "$phone" 2> /dev/null || said it is already starting; for_at_most 600 xcrun simctl bootstatus "$phone" -b
said installing the app; for_at_most 300 xcrun simctl install booted build/ios/Build/Products/Debug-iphonesimulator/App.app
said opening the app; for_at_most 300 xcrun simctl launch --stdout="$PWD/out/app.log" --stderr="$PWD/out/app.err" booted com.getfilmdesk.app
said watching
ok=0; watch || ok=1
home=$(xcrun simctl get_app_container booted com.getfilmdesk.app data); ls -lR "$home/Library/Caches/share" | tee out/files.txt || true; cp -R "$home/Library/Caches/share" out/saved || true
tail -c 3000 out/app.log out/app.err || true
for_at_most 120 npx tsx test/phone/sheet.ts || said "no sheet of pictures"
exit $ok
