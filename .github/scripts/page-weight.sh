#!/usr/bin/env bash
# Fails when a page is too heavy. Page weight = gzipped size of the HTML plus the scripts and stylesheets it loads from this site.
# Images load later and are not counted. Usage: .github/scripts/page-weight.sh [dist_dir] [limit_kb]     default: web/dist 300
set -u
root="$(cd "$(dirname "$0")/../.." && pwd)"
dist="${1:-$root/web/dist}"; limit="${2:-300}"
[ -d "$dist" ] || { echo "no build in $dist (run the web build first)" >&2; exit 2; }
fail=0; n=0
while IFS= read -r page; do
  n=$((n+1))
  total="$(gzip -c "$page" | wc -c)"
  for ref in $(grep -oE "(src|href)=\"/[^\"]+\.(js|css)\"" "$page" | sed -E 's/^[a-z]+="//; s/"$//'); do
    [ -f "$dist$ref" ] && total=$((total + $(gzip -c "$dist$ref" | wc -c)))
  done
  kb=$(( (total + 1023) / 1024 ))
  if [ "$kb" -gt "$limit" ]; then echo "FAIL ${page#"$dist"/}: $kb KB is over $limit KB"; fail=1; else echo "ok   ${page#"$dist"/}: $kb KB"; fi
done < <(find "$dist" -name '*.html' | sort)
[ "$n" -gt 0 ] || { echo "FAIL: no pages in $dist"; exit 1; }
exit "$fail"
