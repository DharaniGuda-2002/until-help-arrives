#!/usr/bin/env python3
"""Export the Figma design reference through the official REST API (read-only).

Usage: python3 scripts/figma_export.py --cache DIR [--out docs/figma-reference]

Token: FIGMA_ACCESS_TOKEN, never printed or written. If it is unset the request
is sent without one, for environments whose proxy adds the credential.
API responses are cached in --cache (keep it outside the repository) because
Figma limits calls; delete the cache to fetch a fresh copy.
"""
import argparse, collections, json, os, re, struct, sys, time
import urllib.error, urllib.parse, urllib.request
from pathlib import Path

API = os.environ.get("FIGMA_API_BASE", "https://api.figma.com")
FILE_KEY = "6jraLXOjh2G6DG3qZ5MeUM"
PAGES = {"foundations": "00 — Foundations", "screens": "01 — Screens", "components": "02 — Components"}
EXPECTED_SCREENS = 24
SCALE = 2
KEEP = """id name type visible opacity characters style styleOverrideTable characterStyleOverrides
absoluteBoundingBox absoluteRenderBounds relativeTransform size constraints clipsContent
fills strokes strokeWeight individualStrokeWeights strokeAlign strokeDashes cornerRadius
rectangleCornerRadii effects blendMode layoutMode layoutWrap layoutSizingHorizontal
layoutSizingVertical primaryAxisSizingMode counterAxisSizingMode primaryAxisAlignItems
counterAxisAlignItems layoutAlign layoutGrow layoutPositioning itemSpacing counterAxisSpacing
paddingLeft paddingRight paddingTop paddingBottom minWidth maxWidth minHeight maxHeight
componentId componentProperties componentPropertyDefinitions componentPropertyReferences
overrides styles boundVariables explicitVariableModes interactions""".split()


def api_get(path, **query):
    url = f"{API}{path}" + ("?" + urllib.parse.urlencode(query) if query else "")
    token = os.environ.get("FIGMA_ACCESS_TOKEN")
    for attempt in range(3):
        req = urllib.request.Request(url)
        if token:
            # Unredirected: the token must never follow a redirect to another host.
            req.add_unredirected_header("X-Figma-Token", token)
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            retry = e.headers.get("Retry-After", "")
            if e.code == 429 and retry.isdigit() and int(retry) <= 60 and attempt < 2:
                time.sleep(int(retry))
                continue
            sys.exit(f"Figma API HTTP {e.code} for {path}; Retry-After={retry or 'n/a'}: "
                     f"{e.read(300).decode(errors='replace')}")


def cached(path, fetch):
    if not path.exists():
        path.write_text(json.dumps(fetch(), ensure_ascii=False))
    return json.loads(path.read_text())


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def walk(node):
    yield node
    for child in node.get("children", []):
        yield from walk(child)


def slim(node):
    out = {k: node[k] for k in KEEP if k in node}
    if "children" in node:
        out["children"] = [slim(c) for c in node["children"]]
    return out


def hex_color(paint):
    c = paint["color"]
    return "#" + "".join(f"{round(c[k] * 255):02X}" for k in "rgb")


def alpha(paint):
    return round(paint.get("opacity", 1) * paint["color"].get("a", 1), 3)


def summary(node):
    colors, fonts = collections.Counter(), collections.Counter()
    for n in walk(node):
        for kind in ("fills", "strokes"):
            for p in n.get(kind) or []:
                if p.get("type") == "SOLID" and p.get("visible", True):
                    colors[(hex_color(p), alpha(p), "text" if n["type"] == "TEXT" else kind)] += 1
        s = n.get("style")
        if n["type"] == "TEXT" and s:
            fonts[(s.get("fontFamily"), s.get("fontWeight"), s.get("fontSize"), s.get("lineHeightPx"))] += 1
    return {
        "colors": [dict(hex=h, opacity=a, use=u, count=c) for (h, a, u), c in colors.most_common()],
        "typography": [dict(family=f, weight=w, size=s, lineHeight=l, count=c)
                       for (f, w, s, l), c in fonts.most_common()],
    }


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def png_size(data):
    if data[:8] != b"\x89PNG\r\n\x1a\n" or b"IEND" not in data[-12:]:
        raise ValueError("not a complete PNG")
    return struct.unpack(">II", data[16:24])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", type=Path, required=True)
    ap.add_argument("--out", type=Path, default=Path("docs/figma-reference"))
    a = ap.parse_args()
    a.cache.mkdir(parents=True, exist_ok=True)

    file = cached(a.cache / "file.json", lambda: api_get(f"/v1/files/{FILE_KEY}"))
    found = {p["name"]: p for p in file["document"]["children"]}
    missing = [n for n in PAGES.values() if n not in found]
    if missing:
        sys.exit(f"Missing pages {missing}; file has {list(found)}")
    page = {k: found[v] for k, v in PAGES.items()}

    def in_subtree(field, *nodes):
        ids = {n.get("componentId") or n["id"] for p in nodes for n in walk(p)}
        return {k: v for k, v in file.get(field, {}).items() if k in ids}

    write(a.out / "foundations/layers.json", slim(page["foundations"]))
    write(a.out / "foundations/observed-values.json",
          {k: summary(p) for k, p in page.items()})
    write(a.out / "foundations/styles.json", file.get("styles", {}))
    write(a.out / "components/layers.json", slim(page["components"]))
    usage = collections.defaultdict(list)
    for s in page["screens"]["children"]:
        for n in walk(s):
            if n["type"] == "INSTANCE":
                usage[n["componentId"]].append({"screen": s["name"], "instanceId": n["id"], "name": n["name"]})
    write(a.out / "components/components.json", {
        "components": file.get("components", {}), "componentSets": file.get("componentSets", {}),
        "usageByScreen": usage})

    screens = [n for n in page["screens"]["children"] if n["type"] == "FRAME"]
    if len(screens) != EXPECTED_SCREENS:
        sys.exit(f"Expected {EXPECTED_SCREENS} screen frames, found {len(screens)}: {[s['name'] for s in screens]}")

    manifest_path = a.out / "screen-manifest.json"
    old = {}
    if manifest_path.exists():  # descriptions are hand-written; keep them on re-export
        old = {s["nodeId"]: s.get("description") for s in json.loads(manifest_path.read_text())["screens"]}
    (a.out / "screens").mkdir(parents=True, exist_ok=True)
    pngs = a.cache / "png"
    pngs.mkdir(exist_ok=True)
    local = lambda s: pngs / (s["id"].replace(":", "-") + ".png")
    todo = [s for s in screens if not local(s).exists()]
    for i in range(0, len(todo), EXPECTED_SCREENS):
        batch = todo[i:i + EXPECTED_SCREENS]
        res = api_get(f"/v1/images/{FILE_KEY}", ids=",".join(s["id"] for s in batch), format="png", scale=SCALE)
        for s in batch:  # URLs expire: download now, without the token
            url = (res.get("images") or {}).get(s["id"])
            if not url:
                print(f"WARNING: no render for {s['name']}: {res.get('err')}", file=sys.stderr)
                continue
            with urllib.request.urlopen(url, timeout=120) as r:
                data = r.read()
            png_size(data)
            local(s).write_bytes(data)

    entries, failed = [], []
    for order, s in enumerate(screens, 1):
        base = slug(s["name"])
        write(a.out / f"screens/{base}.json", slim(s))
        if not local(s).exists():
            failed.append(s["name"])
            continue
        data = local(s).read_bytes()
        w, h = png_size(data)
        box = s["absoluteBoundingBox"]
        if abs(w - box["width"] * SCALE) > 2 or abs(h - box["height"] * SCALE) > 2:
            print(f"WARNING: {s['name']} rendered {w}x{h}, frame is {box['width']}x{box['height']}", file=sys.stderr)
        (a.out / f"screens/{base}.png").write_bytes(data)
        entries.append({
            "order": order, "name": s["name"], "nodeId": s["id"], "description": old.get(s["id"]),
            "image": f"screens/{base}.png", "layers": f"screens/{base}.json",
            "width": box["width"], "height": box["height"],
            "text": [n["characters"] for n in walk(s) if n["type"] == "TEXT" and n.get("visible", True)],
        })
    if failed:
        sys.exit(f"INCOMPLETE: {len(entries)}/{EXPECTED_SCREENS} images; missing {failed}")
    write(manifest_path, {"fileKey": FILE_KEY, "fileName": file.get("name"), "fileVersion": file.get("version"),
                          "lastModified": file.get("lastModified"), "imageScale": SCALE, "screens": entries})
    print(f"OK: {len(entries)}/{EXPECTED_SCREENS} screens exported to {a.out}")


if __name__ == "__main__":
    main()
