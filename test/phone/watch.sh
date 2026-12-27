# Waits for the app to report "done" or "failed" to test/phone/server.ts, with a picture of the screen every 15 seconds. The caller defines shot().
mkdir -p out/screens
OUT=out/steps.json npx tsx test/phone/server.ts > out/server.log 2>&1 &
server=$!
for i in $(seq 20); do curl -sf localhost:4330/api/plan > /dev/null && break; sleep 1; done
watch() {
  for i in $(seq 40); do sleep 15; [ -f out/steps.json ] && echo "$(date -u +%H:%M:%S) $(grep '"step"' out/steps.json | tail -1)"; shot "out/screens/$(printf %02d "$i").png"; grep -qE '"step": "(done|failed)"' out/steps.json 2>/dev/null && break; done
  sleep 3; shot out/screens/last.png; kill $server; cat out/steps.json; grep -q '"step": "done"' out/steps.json
}
