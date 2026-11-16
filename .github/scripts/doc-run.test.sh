#!/usr/bin/env bash
# Tests .github/scripts/doc-run.sh and the mock API: the real quickstart passes, a broken doc fails, the mock keeps the OpenAPI shape.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$(dirname "$here")")"
fail=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: expected '$3' got '$2'"; fail=1; fi; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

out="$(bash "$here/doc-run.sh" "$root/guides/api-quickstart.md")"; code=$?
check "quickstart passes" "$code" 0
check "quickstart ran 4 curl blocks" "$(echo "$out" | grep -c '4 curl blocks ok')" 1

printf '```bash\ncurl -s "$API/v1/nope"\n```\n' > "$tmp/bad1.md"
bash "$here/doc-run.sh" "$tmp/bad1.md" >/dev/null; check "unknown route fails" "$?" 1
printf '```bash\ncurl -s "$API/health"\n# expect: "ok":false\n```\n' > "$tmp/bad2.md"
bash "$here/doc-run.sh" "$tmp/bad2.md" >/dev/null; check "wrong expectation fails" "$?" 1
printf 'no blocks here\n' > "$tmp/bad3.md"
bash "$here/doc-run.sh" "$tmp/bad3.md" >/dev/null; check "doc with no curl block fails" "$?" 1

shape="$(node --input-type=module -e '
import {readFileSync} from "node:fs";
import {FIXTURES} from "'"$here"'/mock-api.mjs";
const o=JSON.parse(readFileSync("'"$root"'/sdk/openapi.json","utf8"));
const deref=(s)=>s.$ref?o.components.schemas[s.$ref.split("/").pop()]:s;
let bad=[];
for (const [p,body] of Object.entries(FIXTURES)) {
  const s=deref(o.paths[p].get.responses["200"].content["application/json"].schema);
  for (const k of s.required||[]) if(!(k in body)) bad.push(p+" lacks "+k);
  for (const k of Object.keys(body)) if(!(k in s.properties)) bad.push(p+" has extra "+k);
}
console.log(bad.join("; ")||"match");')"
check "mock fixtures match sdk/openapi.json" "$shape" match
exit "$fail"
