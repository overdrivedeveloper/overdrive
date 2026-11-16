#!/usr/bin/env bash
# Prints the daily toll of each live gear at one or more yearly volatilities.
# Formula: toll per day = 1/2 x p x (p - 1) x sigma^2 / 365, as a percent of token value, before usage.
# Usage: .github/scripts/toll-table.sh [sigma_percent ...]      default: 30 45 60 80
# Cruise (power 1.5) and Sport (power 2) are live. Race, Eco and Reverse: Coming soon.
set -u
[ "$#" -gt 0 ] || set -- 30 45 60 80
for s in "$@"; do
  case "$s" in ''|*[!0-9.]*) echo "sigma must be a positive number of percent, got: $s" >&2; exit 2;; esac
done
printf '%-14s %-18s %-18s\n' "volatility" "Cruise (1.5)" "Sport (2)"
for s in "$@"; do
  awk -v s="$s" 'BEGIN {
    sg = s / 100
    printf "%-14s %-18s %-18s\n", s " percent", sprintf("%.3f percent/day", 0.5*1.5*0.5*sg*sg/365*100), sprintf("%.3f percent/day", 0.5*2*1*sg*sg/365*100)
  }'
done
echo "Race, Eco and Reverse: Coming soon. Figures are before usage and trading costs."
