set -eu
. test/phone/watch.sh
shot() { xcrun simctl io booted screenshot "$1" > /dev/null 2>&1 || true; }
phone=$(xcrun simctl list devices available | grep -E 'iPhone [0-9]+ Pro \(' | tail -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$phone"; xcrun simctl bootstatus "$phone" -b > /dev/null
xcrun simctl install booted build/ios/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl launch --stdout="$PWD/out/app.log" --stderr="$PWD/out/app.err" booted com.getfilmdesk.app
ok=0; watch || ok=1
home=$(xcrun simctl get_app_container booted com.getfilmdesk.app data); ls -lR "$home/Library/Caches/share" | tee out/files.txt || true; cp -R "$home/Library/Caches/share" out/saved || true
tail -c 3000 out/app.log out/app.err || true
npx tsx test/phone/sheet.ts || true
exit $ok
