#!/usr/bin/env bash
set -euo pipefail
# Linux CI only; isolated loopback and disposable local state, never deploy.
: "${JW371_WRANGLER:?Supply path to pinned Wrangler executable}"
export JW371_LOCAL_SETUP_CODE
JW371_LOCAL_SETUP_CODE="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
export WRANGLER_SEND_METRICS=false CI=true
state="$(mktemp -d)"
origin=http://127.0.0.1:18793
pid=
stop(){
 if [[ -n "$pid" ]]; then kill -TERM -- "-$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; pid=; fi
}
cleanup(){ stop; rm -rf -- "$state"; }
trap cleanup EXIT
if curl --noproxy '*' --max-time 1 -fsS "$origin/setup" >/dev/null 2>&1; then
 echo 'Refusing to use an existing local server'; exit 1
fi
start(){
 setsid "$JW371_WRANGLER" dev --local --ip 127.0.0.1 --port 18793 --persist-to "$state" \
  --var "SETUP_CODE:$JW371_LOCAL_SETUP_CODE" --show-interactive-dev-session=false >"$state/runtime.log" 2>&1 &
 pid=$!
 for ((i=0;i<90;i++)); do
  if ! kill -0 "$pid" 2>/dev/null; then cat "$state/runtime.log"; return 1; fi
  if curl --noproxy '*' --max-time 1 -fsS "$origin/setup" >/dev/null 2>&1; then return; fi
  sleep 1
 done
 cat "$state/runtime.log"; return 1
}
start
if ! initial="$(node tools/cloud-native-smoke.mjs "$origin" initial)"; then cat "$state/runtime.log"; exit 1; fi
echo "$initial"
stop
start
if ! restart="$(node tools/cloud-native-smoke.mjs "$origin" restart)"; then cat "$state/runtime.log"; exit 1; fi
echo "$restart"
INITIAL="$initial" RESTART="$restart" node -e "const a=JSON.parse(process.env.INITIAL),b=JSON.parse(process.env.RESTART);if(a.world!==b.world||a.revision!==b.revision)throw Error('World identity or revision changed after restart')"
