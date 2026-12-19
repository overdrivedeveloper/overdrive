#!/usr/bin/env python3
"""Repository hygiene gate (CI and .github/scripts/ci-local.sh). Prints one FAIL line per problem and exits 1 on any:

  - dependencies: exact versions (no ^, ~, ranges, tags) in every Bun package (app/, sdk/, sdk/mcp/, and web/ or web/exit/
    when they have a package.json); a committed bun.lock and a bunfig.toml minimumReleaseAge guard in each;
    install hooks that run `bun install` use --frozen-lockfile;
  - Solidity: deployable contracts in contracts/src use a fixed pragma (`pragma solidity 0.8.x;`); interfaces and
    shared libraries may keep a range;
  - runtimes: bun, node, python and foundry are pinned exactly in CI (workflow env), `.github/.tool-versions`, `app/python/.python-version`
    and the `packageManager` / `engines` fields of app, sdk and mcp, and all of them agree;
  - CI: every `uses:` in .github/workflows is pinned to a full commit SHA, and every workflow sets `permissions:`;
  - private files: a test that reads the word denylist (left out of the public copy) checks that it exists first,
    so the same test passes in the private repo and in public CI.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
EXACT = re.compile(r"^(\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?|file:.+|workspace:.+|link:.+)$")
PACKAGES = ("app", "sdk", "sdk/mcp", "web", "web/exit")
OPTIONAL = ("web", "web/exit")  # checked only when the folder has a package.json
problems = []


def bad(msg):
    problems.append(msg)


# ---- dependencies
for pkg_dir in PACKAGES:
    d = ROOT / pkg_dir
    if not (d / "package.json").exists():
        if pkg_dir not in OPTIONAL:
            bad(f"{pkg_dir}/package.json is missing")
        continue
    pkg = json.loads((d / "package.json").read_text())
    for section in ("dependencies", "devDependencies", "optionalDependencies", "peerDependencies"):
        for name, spec in pkg.get(section, {}).items():
            if section == "peerDependencies":
                continue  # a library's peer range is a compatibility statement, not an install
            if not EXACT.match(spec):
                bad(f"{pkg_dir}/package.json: {name} is '{spec}', pin an exact version")
    for script, cmd in pkg.get("scripts", {}).items():
        if script in ("postinstall", "preinstall", "install", "prepare") and "bun install" in cmd and "--frozen-lockfile" not in cmd:
            bad(f"{pkg_dir}/package.json: {script} runs a non-frozen bun install")
    has_deps = any(pkg.get(s) for s in ("dependencies", "devDependencies", "optionalDependencies"))
    if pkg_dir == "web":  # web is the one npm package (the team's Vite toolchain): lockfile = package-lock.json, CI uses npm ci
        if has_deps and not (d / "package-lock.json").exists():
            bad("web/package-lock.json is missing (commit the lockfile)")
        continue
    if has_deps and not (d / "bun.lock").exists():
        bad(f"{pkg_dir}/bun.lock is missing (commit the lockfile)")
    bunfig = d / "bunfig.toml"
    if has_deps and (not bunfig.exists() or not re.search(r"^\s*minimumReleaseAge\s*=\s*[1-9]\d*", bunfig.read_text(), re.M)):
        bad(f"{pkg_dir}/bunfig.toml: set [install] minimumReleaseAge")

# ---- fixed pragmas on deployable contracts (interfaces and libraries are compiled into other contracts)
RANGE_OK = ("contracts/src/interfaces/", "contracts/src/libs/")
for sol in sorted((ROOT / "contracts" / "src").rglob("*.sol")):
    rel = sol.relative_to(ROOT).as_posix()
    if rel.startswith(RANGE_OK):
        continue
    m = re.search(r"^\s*pragma solidity ([^;]+);", sol.read_text(), re.M)
    if not m:
        bad(f"{rel}: no pragma")
    elif not re.fullmatch(r"0\.8\.\d+", m.group(1).strip()):
        bad(f"{rel}: floating pragma '{m.group(1).strip()}', use a fixed version")

# ---- GitHub Actions pinned by SHA, permissions set
for wf in sorted((ROOT / ".github" / "workflows").glob("*.y*ml")):
    text = wf.read_text()
    rel = wf.relative_to(ROOT).as_posix()
    if not re.search(r"^permissions:", text, re.M):
        bad(f"{rel}: no top-level permissions:")
    for line_no, line in enumerate(text.splitlines(), 1):
        m = re.match(r"\s*-?\s*uses:\s*([^\s#]+)", line)
        if m and not m.group(1).startswith("./") and not re.search(r"@[0-9a-f]{40}$", m.group(1)):
            bad(f"{rel}:{line_no}: action '{m.group(1)}' is not pinned to a commit SHA")
        # I5-4: a tool installed globally in a workflow carries an exact version (no range, no tag, no bare name)
        for spec in re.findall(r"npm (?:install|i) (?:-g|--global)((?:\s+\"?[@\w./^~<>=*-]+\"?)+)", line):
            for pkg in spec.split():
                pkg = pkg.strip('"')
                if not re.fullmatch(r"(@[\w.-]+/)?[\w.-]+@\d+\.\d+\.\d+", pkg):
                    bad(f"{rel}:{line_no}: global npm install '{pkg}' is not pinned to an exact version")

# ---- runtime pins agree everywhere
ci_text = (ROOT / ".github" / "workflows" / "ci.yml").read_text()


def ci_env(name):
    m = re.search(rf'^\s*{name}:\s*"?v?([0-9][^"\s]*)"?\s*$', ci_text, re.M)
    if not m:
        bad(f"ci.yml: env {name} is missing or not an exact version")
        return None
    return m.group(1)


pins = {"bun": ci_env("BUN_VERSION"), "nodejs": ci_env("NODE_VERSION"), "python": ci_env("PYTHON_VERSION"), "foundry": ci_env("FOUNDRY_VERSION")}
for tool, ver in pins.items():
    if ver and not re.fullmatch(r"\d+\.\d+\.\d+", ver):
        bad(f"ci.yml: {tool} '{ver}' is not an exact x.y.z version")
tv = {}
tv_file = ROOT / ".github" / ".tool-versions"
if tv_file.exists():
    for line in tv_file.read_text().split("\n"):
        parts = line.split()
        if len(parts) == 2:
            tv[parts[0]] = parts[1]
else:
    bad(".github/.tool-versions is missing")
for tool, ver in pins.items():
    if ver and tv.get(tool) != ver:
        bad(f".github/.tool-versions: {tool} is '{tv.get(tool)}', ci.yml says '{ver}'")
# the server provision script pins the same Bun and Foundry as CI
prov = ROOT / "app" / "scripts" / "server" / "provision.sh"
if prov.exists():
    ptxt = prov.read_text()
    for tool, var in (("bun", "BUN_VERSION"), ("foundry", "FOUNDRY_VERSION")):
        pm = re.search(rf'^{var}="?v?([0-9][^"\s]*)"?\s*$', ptxt, re.M)
        if not pm:
            bad(f"provision.sh: {var} is missing")
        elif pins.get(tool) and pm.group(1) != pins[tool]:
            bad(f"provision.sh: {var} is '{pm.group(1)}', ci.yml says '{pins[tool]}' (server and CI must match)")
else:
    bad("app/scripts/server/provision.sh is missing")
deep_wf = ROOT / ".github" / "workflows" / "deep-invariants.yml"
if deep_wf.exists():
    dm = re.search(r"^\s*FOUNDRY_VERSION:\s*\"?v?([0-9][^\"\s]*)\"?\s*$", deep_wf.read_text(), re.M)
    if not dm or dm.group(1) != pins.get("foundry"):
        bad(f"deep-invariants.yml: FOUNDRY_VERSION is '{dm.group(1) if dm else None}', ci.yml says '{pins.get('foundry')}'")
py_file = ROOT / "app" / "python" / ".python-version"
if not py_file.exists() or py_file.read_text().strip() != pins["python"]:
    bad(f"app/python/.python-version must be {pins['python']} (as in ci.yml)")
for pkg_dir in ("app", "sdk", "sdk/mcp"):
    pj = ROOT / pkg_dir / "package.json"
    if not pj.exists():
        continue
    pkg = json.loads(pj.read_text())
    if pkg.get("packageManager") != f"bun@{pins['bun']}":
        bad(f"{pkg_dir}/package.json: packageManager must be bun@{pins['bun']}")
    eng = pkg.get("engines", {})
    if eng.get("bun") != pins["bun"]:
        bad(f"{pkg_dir}/package.json: engines.bun must be {pins['bun']}")
    if pkg_dir not in ("sdk/mcp", "sdk") and eng.get("node") != pins["nodejs"]:  # mcp and sdk are published: their node range is for consumers
        bad(f"{pkg_dir}/package.json: engines.node must be {pins['nodejs']}")
    if pkg_dir in ("sdk/mcp", "sdk") and "node" not in eng:
        bad(f"{pkg_dir}/package.json: engines.node is missing")


# ---- tests that read a file the public sync leaves out must check that it exists first
PRIVATE_ONLY = (".githooks/public-guard.denylist",)
GUARDS = ("existsSync", "-f ", "os.path.exists", ".exists()", "test -e", "-e ")
for top in ("app", "sdk", "web", "scripts", ".github/scripts"):
    base = ROOT / top
    if not base.is_dir():
        continue
    for f in base.rglob("*"):
        if not f.is_file() or "node_modules" in f.parts or not re.search(r"(\.test\.(ts|tsx|mjs|js|sh)|_test\.py)$", f.name):
            continue
        text = f.read_text(errors="ignore")
        name = next((x for x in PRIVATE_ONLY if pathlib.Path(x).name in text), None)
        if name and not any(g in text for g in GUARDS):
            bad(f"{f.relative_to(ROOT)} reads {name} without checking it exists (public CI has no such file)")

for p in problems:
    print(f"FAIL {p}")
if problems:
    sys.exit(f"{len(problems)} hygiene problem(s)")
print("hygiene: dependencies pinned and frozen, pragmas fixed, actions pinned, runtimes pinned")
