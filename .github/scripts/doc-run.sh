#!/usr/bin/env bash
# Runs every ```bash block of a doc that holds a curl against a mock API and checks the output.
# Usage: .github/scripts/doc-run.sh guides/api-quickstart.md
# A block passes when curl succeeds, the output is JSON and every "# expect: <text>" line of the block is found in it.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
doc="${1:?usage: doc-run.sh <doc.md>}"
[ -f "$doc" ] || { echo "no such doc: $doc" >&2; exit 2; }
tmp="$(mktemp -d)"; pid=""
trap '[ -n "$pid" ] && kill "$pid" 2>/dev/null; wait 2>/dev/null; rm -rf "$tmp"' EXIT
node "$here/mock-api.mjs" "$tmp/port" 2>/dev/null & pid=$!
disown
for _ in $(seq 1 50); do [ -s "$tmp/port" ] && break; sleep 0.1; done
[ -s "$tmp/port" ] || { echo "mock API did not start" >&2; exit 2; }
export API="http://127.0.0.1:$(cat "$tmp/port")"

# split the doc into one file per bash block
awk -v dir="$tmp" '/^```bash/{n++; inb=1; next} /^```/{inb=0; next} inb{print > (dir "/block" n ".sh")}' "$doc"
fail=0; ran=0
for b in "$tmp"/block*.sh; do
  [ -f "$b" ] || continue
  grep -q 'curl' "$b" || continue
  ran=$((ran+1))
  out="$(bash "$b" 2>&1)"; code=$?
  if [ "$code" -ne 0 ]; then echo "FAIL block $ran: curl exited $code"; fail=1; continue; fi
  if ! printf '%s' "$out" | node -e 'JSON.parse(require("fs").readFileSync(0,"utf8"))' 2>/dev/null; then echo "FAIL block $ran: output is not JSON: $out"; fail=1; continue; fi
  if printf '%s' "$out" | grep -q '"NOT_FOUND"'; then echo "FAIL block $ran: route not found"; fail=1; continue; fi
  while IFS= read -r line; do
    want="${line#\# expect: }"
    printf '%s' "$out" | grep -qF -- "$want" || { echo "FAIL block $ran: output lacks $want"; fail=1; }
  done < <(grep '^# expect: ' "$b")
done
[ "$ran" -gt 0 ] || { echo "FAIL: no curl blocks found in $doc"; exit 1; }
[ "$fail" -eq 0 ] && echo "doc-run: $ran curl blocks ok in $doc"
exit "$fail"
