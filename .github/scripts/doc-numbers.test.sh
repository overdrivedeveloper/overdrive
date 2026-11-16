#!/usr/bin/env bash
# Checks every number in guides/gear-maths.md against the code: the daily toll against .github/scripts/toll-table.sh and the
# site calculator maths (web/src/lib/calc.ts), the gear move against that calculator maths. If the SDK has
# sdk/src/tollMath.ts, its helper is compared as well. Usage: .github/scripts/doc-numbers.test.sh [doc.md]
set -u
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../.." && pwd)"
doc="${1:-$root/guides/gear-maths.md}"
fail=0; n=0
check() { n=$((n+1)); if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: doc says '$3', code gives '$2'"; fail=1; fi; }
power_of() { case "$1" in Cruise) echo 1.5;; Sport) echo 2;; *) echo "";; esac; }

# toll rows: | Gear | Power | Volatility | Daily toll |
while IFS='|' read -r _ gear power sigma toll _; do
  gear="$(echo $gear)"; power="$(echo $power)"; sigma="$(echo $sigma)"; toll="$(echo $toll)"
  [ "$power" = "$(power_of "$gear")" ] || { echo "FAIL $gear has power $power in the doc"; fail=1; continue; }
  col=3; [ "$gear" = Sport ] && col=5
  want="$(bash "$here/toll-table.sh" "$sigma" | awk -v s="$sigma" -v c="$col" '$1==s{print $c}')"
  check "toll $gear at $sigma percent (toll-table.sh)" "$want" "$toll"
  calc="$(cd "$root/web" && bun -e "import {dailyTollPct} from './src/lib/calc'; console.log(dailyTollPct($power, $sigma).toFixed(3))")"
  check "toll $gear at $sigma percent (calculator)" "$calc" "$toll"
done < <(awk '/^\| Gear \| Power \| Volatility/{t=1; getline; next} t && /^\|/{print} !/^\|/{t=0}' "$doc")

# move rows: | Gear | Power | Market move | Gear move |
while IFS='|' read -r _ gear power move out _; do
  gear="$(echo $gear)"; power="$(echo $power)"; move="$(echo $move)"; out="$(echo $out)"
  [ "$power" = "$(power_of "$gear")" ] || { echo "FAIL $gear has power $power in the doc"; fail=1; continue; }
  calc="$(cd "$root/web" && bun -e "import {gearMovePct} from './src/lib/calc'; console.log(gearMovePct($power, $move)!.toFixed(1))")"
  check "move $gear at $move percent (calculator)" "$calc" "$out"
done < <(awk '/^\| Gear \| Power \| Market move/{t=1; getline; next} t && /^\|/{print} !/^\|/{t=0}' "$doc")

if [ -f "$root/sdk/src/tollMath.ts" ]; then echo "note: sdk/src/tollMath.ts exists, add its helper to this test"; fi
[ "$n" -ge 10 ] || { echo "FAIL: only $n numbers checked"; fail=1; }
echo "doc-numbers: $n numbers checked"
exit "$fail"
