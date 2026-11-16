#!/usr/bin/env bash
# Checks that every alert in the alert glossary has a matching heading in the runbook.
# Usage: .github/scripts/check-alerts.sh [glossary.md] [runbook.md]   default: guides/alert-glossary.md guides/runbooks/alerts.md
set -u
root="$(cd "$(dirname "$0")/../.." && pwd)"
gl="${1:-$root/guides/alert-glossary.md}"; rb="${2:-$root/guides/runbooks/alerts.md}"
[ -f "$gl" ] && [ -f "$rb" ] || { echo "missing glossary or runbook" >&2; exit 2; }
fail=0; n=0
while IFS= read -r name; do
  n=$((n+1))
  grep -qxF -- "## $name" "$rb" || { echo "MISSING heading for alert: $name"; fail=1; }
done < <(sed -nE 's/^\| `([^`]+)` \|.*/\1/p' "$gl")
[ "$n" -gt 0 ] || { echo "FAIL: no alerts found in $gl"; exit 1; }
[ "$fail" -eq 0 ] && echo "check-alerts: $n alerts, each has a runbook heading"
exit "$fail"
