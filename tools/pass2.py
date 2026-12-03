"""Second pass, run after mirror.py:
  1. Finds the /admin app's inner pages from its scripts and saves them (with their assets).
  2. Saves the Next.js navigation payload (RSC) of every saved page as <page>/__rsc.txt,
     so clicking between pages works exactly like the live site, without full reloads.
Usage: python -I pass2.py
"""
import importlib.util
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("mirror", os.path.join(HERE, "mirror.py"))
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)
SITE = M.SITE


def admin_routes():
    routes = set()
    root = os.path.join(SITE, "admin", "_next")
    for dp, _, fs in os.walk(root):
        for f in fs:
            if not f.endswith(".js"):
                continue
            t = open(os.path.join(dp, f), encoding="utf-8", errors="replace").read()
            for m in re.finditer(r'(?:href|push|replace|redirect)\s*[:(]\s*["\'`](/[a-z0-9\-/]*)["\'`]', t):
                routes.add(m.group(1))
            # app-router page chunks name their route: static/chunks/app/<route>/page-xxxx.js
            for m in re.finditer(r'static/chunks/app/([a-z0-9\-/()\[\]]+)/page-[0-9a-f]+\.js', t):
                r = "/" + re.sub(r"\([^)]*\)/?", "", m.group(1)).strip("/")
                if "[" not in r:
                    routes.add(r)
    return sorted(r for r in routes if not r.startswith("/api") and not r.startswith("/_next"))


def saved_pages():
    out = []
    for dp, _, fs in os.walk(SITE):
        if "index.html" in fs:
            rel = os.path.relpath(dp, SITE).replace("\\", "/")
            out.append("/" if rel == "." else "/" + rel)
    return sorted(out)


def save_rsc(pages):
    ok = 0
    for p in pages:
        url = M.BASE + p
        req = M.urllib.request.Request(url, headers={"User-Agent": M.UA, "RSC": "1", "Accept": "*/*", "Accept-Encoding": "gzip"})
        try:
            with M.urllib.request.urlopen(req, timeout=40) as r:
                data = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    data = M.gzip.decompress(data)
                if "x-component" not in r.headers.get("Content-Type", ""):
                    M.LOG["failed"].append([p + " (rsc)", r.headers.get("Content-Type")]); continue
        except Exception as e:
            M.LOG["failed"].append([p + " (rsc)", str(e)]); continue
        d = SITE if p == "/" else os.path.join(SITE, *p.strip("/").split("/"))
        M.save(os.path.join(d, "__rsc.txt"), data)
        ok += 1
    print("rsc payloads saved:", ok, "of", len(pages))


def main():
    log_fp = os.path.join(HERE, "..", "mirror-log.json")
    M.LOG.update(json.load(open(log_fp, encoding="utf-8")))
    routes = admin_routes()
    print("admin routes found in scripts:", routes)
    seeds = ["/admin" + (r if r != "/" else "") for r in routes]
    _, assets, api = M.crawl_pages(seeds, admin=True)
    M.fetch_assets(assets, "/admin")
    M.rewrite_pages()
    pages = saved_pages()
    save_rsc(pages)
    M.LOG["admin_routes_from_scripts"] = routes
    json.dump(M.LOG, open(log_fp, "w", encoding="utf-8"), indent=1)
    print("pages on disk:", len(pages))


if __name__ == "__main__":
    main()
