#!/usr/bin/env bash
# Tests .github/scripts/check-alerts.sh on the real docs and on fixtures.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$(dirname "$here")")"
fail=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: expected '$3' got '$2'"; fail=1; fi; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
out="$(bash "$here/check-alerts.sh")"; check "real runbook covers the real glossary" "$?" 0
check "30 alerts counted" "$(echo "$out" | grep -c '30 alerts')" 1
printf '| Alert | Means |\n|---|---|\n| `crank late` | x |\n| `new alert <name>` | y |\n' > "$tmp/g.md"
printf '## crank late\n\n1. step\n' > "$tmp/r.md"
o="$(bash "$here/check-alerts.sh" "$tmp/g.md" "$tmp/r.md")"; check "a missing heading fails" "$?" 1
check "the missing alert is named" "$(echo "$o" | grep -c 'new alert <name>')" 1
check "every runbook entry has at least one numbered step" "$(awk '/^## /{if(h&&!s)bad++; h=1; s=0} /^1\. /{s=1} END{if(h&&!s)bad++; print bad+0}' "$root/guides/runbooks/alerts.md")" 0
exit "$fail"
