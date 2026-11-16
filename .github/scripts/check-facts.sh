#!/usr/bin/env bash
# Checks that every external address in the deployment files is listed in the chain facts, and nothing differs.
# Usage: .github/scripts/check-facts.sh [facts.md] [deployment.json ...]
#   defaults: guides/chain-facts.md and app/deployments/*.json (schema.json is skipped)
# The zero address is skipped. Comparison ignores upper and lower case.
set -u
root="$(cd "$(dirname "$0")/../.." && pwd)"
facts="${1:-$root/guides/chain-facts.md}"; [ "$#" -gt 0 ] && shift
[ -f "$facts" ] || { echo "no facts file: $facts" >&2; exit 2; }
if [ "$#" -gt 0 ]; then files=("$@"); else files=(); for f in "$root"/app/deployments/*.json; do [ "$(basename "$f")" = schema.json ] || files+=("$f"); done; fi
lower_facts="$(tr 'A-Z' 'a-z' < "$facts")"
fail=0; n=0
for f in "${files[@]}"; do
  while IFS=$'\t' read -r key addr; do
    n=$((n+1))
    l="$(printf '%s' "$addr" | tr 'A-Z' 'a-z')"
    if printf '%s' "$lower_facts" | grep -qF -- "$l"; then echo "ok   $(basename "$f") external.$key $addr"; else echo "FAIL $(basename "$f") external.$key $addr is not in $(basename "$facts")"; fail=1; fi
  done < <(node -e '
    const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    for (const [k, v] of Object.entries(d.external || {})) if (/^0x[0-9a-fA-F]{40}$/.test(v) && !/^0x0+$/.test(v)) console.log(k + "\t" + v);
  ' "$f")
done
[ "$n" -gt 0 ] || { echo "FAIL: no external addresses found"; exit 1; }
[ "$fail" -eq 0 ] && echo "check-facts: $n addresses match $(basename "$facts")"
exit "$fail"
