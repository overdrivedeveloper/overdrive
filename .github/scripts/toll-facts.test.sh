#!/usr/bin/env bash
# Tests .github/scripts/toll-table.sh and .github/scripts/check-facts.sh.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$(dirname "$here")")"
fail=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: expected '$3' got '$2'"; fail=1; fi; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

# TSLA Sport at 60 percent: 0.099 percent per day within 0.001
v="$(bash "$here/toll-table.sh" 60 | awk '$1=="60"{print $5}')"
check "Sport at 60 percent is 0.099 within 0.001" "$(awk -v v="$v" 'BEGIN{d=v-0.099; if(d<0)d=-d; print (d<=0.001)?"yes":"no"}')" yes
c="$(bash "$here/toll-table.sh" 60 | awk '$1=="60"{print $3}')"
check "Cruise at 60 percent is 0.037" "$c" 0.037
check "default table has 4 rows" "$(bash "$here/toll-table.sh" | grep -c 'percent/day')" 4
bash "$here/toll-table.sh" abc >/dev/null 2>&1; check "bad sigma refused" "$?" 2
check "table says Coming soon for the others" "$(bash "$here/toll-table.sh" 60 | grep -c 'Race, Eco and Reverse: Coming soon')" 1

bash "$here/check-facts.sh" >/dev/null; check "real deployments match the facts" "$?" 0
printf '{"external":{"usdg":"0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168","poolManager":"0x1111111111111111111111111111111111111111"}}' > "$tmp/bad.json"
out="$(bash "$here/check-facts.sh" "$root/guides/chain-facts.md" "$tmp/bad.json")"; check "wrong address fails" "$?" 1
check "failure names the key" "$(echo "$out" | grep -c 'FAIL bad.json external.poolManager')" 1
printf '{"external":{"usdg":"0X5FC5360D0400A0FD4F2AF552ADD042D716F1D168"}}' | sed 's/0X/0x/' > "$tmp/case.json"
bash "$here/check-facts.sh" "$root/guides/chain-facts.md" "$tmp/case.json" >/dev/null; check "case does not matter" "$?" 0
exit "$fail"
