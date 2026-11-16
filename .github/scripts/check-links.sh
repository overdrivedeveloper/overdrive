#!/usr/bin/env bash
# Finds broken internal links in the site source. An internal link is an href or src that starts with one slash.
# Each path must be "/" , a pre-rendered route in web/scripts/prerender.mjs (served by cleanUrls), a rewrite source in
# web/vercel.json, or a file in web/public. A #hash on a path is ignored.
# Usage: .github/scripts/check-links.sh [web_dir]      default: web
set -u
root="$(cd "$(dirname "$0")/../.." && pwd)"
web="${1:-$root/web}"
[ -d "$web/src" ] || { echo "no web source in $web" >&2; exit 2; }
sources="$(grep -o '"source": *"[^"]*"' "$web/vercel.json" 2>/dev/null | sed 's/.*: *"//; s/"$//')"
sources="$sources
$(grep -oE "path: *'/[^']*'" "$web/scripts/prerender.mjs" 2>/dev/null | sed -E "s/^path: *'//; s/'$//")"
fail=0; n=0
links="$( { grep -rhoE "(href|src)=[\"'][/][^/\"'#?][^\"']*|(href|src)=\{?\`[/][^/\`#?][^\`]*" "$web/src" "$web/index.html" 2>/dev/null; grep -rhoE "(href|src)=[\"']/[\"']" "$web/src" "$web/index.html" 2>/dev/null; } | sed -E "s/^(href|src)=\{?[\"'\`]//" | sed -E 's/[#?\"'"'"'].*$//' | sort -u)"
for p in $links; do
  case "$p" in *'${'*|/src/*) continue;; esac
  n=$((n+1))
  if [ "$p" = "/" ] || printf '%s\n' "$sources" | grep -qxF -- "$p" || [ -e "$web/public$p" ]; then :; else echo "BROKEN $p"; fail=1; fi
done
[ "$fail" -eq 0 ] && echo "check-links: $n internal links ok in $web"
exit "$fail"
