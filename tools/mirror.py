"""Mirror sokrio.com (public site + /admin frontend) into ../site as a portable static copy.

Usage:   python -I mirror.py            (re-run any time to refresh the copy)
Only the Python standard library is used.

What it does
  1. Crawls every public page (sitemap + links found in pages) and saves it as <path>/index.html.
  2. Saves every asset the pages and scripts use: /_next/static/*, /images/*, fonts, icons.
     Webpack chunks that load lazily are found by reading the webpack runtime.
  3. Saves every public GET API response the scripts call (/api/v1/...) as JSON files under /api/...
     (query strings become "@key=value" in the file name).
  4. Does the same for the /admin frontend (a separate Next.js app with basePath /admin).
  5. Rewrites /_next/image?url=... to the original image file, and injects /portable.js into every page,
     which serves the saved API files on any static host (see portable.js).
"""
import concurrent.futures as cf
import gzip
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://sokrio.com"
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", "site"))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"
LOG = {"pages": [], "assets": [], "api": [], "admin_pages": [], "failed": []}

SEED_PAGES = ["/", "/features", "/use-cases", "/pricing", "/results", "/blogs", "/careers", "/contact",
              "/privacy-policy", "/terms-and-conditions", "/refund-policy", "/404-page-that-does-not-exist"]
ADMIN_SEED = ["/admin", "/admin/login"]


def fetch(url, binary=True, tries=3):
    for t in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(req, timeout=40) as r:
                data = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    data = gzip.decompress(data)
                return r.status, r.headers.get("Content-Type", ""), data, r.geturl()
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.headers.get("Content-Encoding") == "gzip":
                try: body = gzip.decompress(body)
                except Exception: pass
            return e.code, e.headers.get("Content-Type", ""), body, url
        except Exception as e:
            if t == tries - 1:
                return 0, "", str(e).encode(), url
            time.sleep(1.5 * (t + 1))


def local_path(path, query="", is_page=False):
    path = urllib.parse.unquote(path.split("#")[0])
    parts = [p for p in path.split("/") if p and p not in (".", "..")]
    if is_page:
        return os.path.join(SITE, *parts, "index.html")
    name = os.path.join(SITE, *parts) if parts else os.path.join(SITE, "index")
    if query:
        safe = re.sub(r"[^A-Za-z0-9=&._,-]", "_", urllib.parse.unquote(query))
        name += "@" + safe
    return name


def save(fp, data):
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    tmp = fp + ".part"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, fp)


# ---------------------------------------------------------------- discovery helpers
ASSET_RE = re.compile(r'(?:src|href|content)=["\'](/[^"\'#\s>]+)')
SRCSET_RE = re.compile(r'srcSet=["\']([^"\']+)|srcset=["\']([^"\']+)', re.I)
NEXT_STATIC_RE = re.compile(r'(?:/admin)?/?_next/static/[A-Za-z0-9_\-./()\[\]%@~+]+?\.(?:js|css|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|gif|ico|json)')
CHUNK_RE = re.compile(r'static/(?:chunks|css|media)/[A-Za-z0-9_\-./()\[\]%@~+]+?\.(?:js|css|woff2?|ttf|png|jpe?g|webp|avif|svg|gif)')
PUBLIC_FILE_RE = re.compile(r'["\'(](/(?:images|fonts|icons|assets|uploads|static|media|videos?)/[^"\'()\s\\]+?\.(?:png|jpe?g|webp|avif|svg|gif|ico|mp4|webm|woff2?|ttf|pdf|json))')
CSS_URL_RE = re.compile(r'url\(\s*["\']?([^"\')]+)["\']?\s*\)')
API_RE = re.compile(r'["\'`](/api/v1/[A-Za-z0-9_\-/.${}]*)')
LINK_RE = re.compile(r'href=["\'](/[^"\'#?\s>]*)')
NEXT_IMAGE_RE = re.compile(r'/_next/image\?url=([^&"\'\s]+)(?:&amp;|&)w=\d+(?:&amp;|&)q=\d+')


def next_image_original(m):
    return urllib.parse.unquote(html.unescape(m.group(1)))


def find_assets(text, prefix=""):
    found = set()
    for m in ASSET_RE.finditer(text):
        found.add(m.group(1))
    for m in SRCSET_RE.finditer(text):
        for part in (m.group(1) or m.group(2)).split(","):
            u = part.strip().split(" ")[0]
            if u.startswith("/"):
                found.add(html.unescape(u))
    for m in NEXT_STATIC_RE.finditer(text):
        s = m.group(0)
        found.add(s if s.startswith("/") else "/" + s)
    for m in CHUNK_RE.finditer(text):
        found.add(prefix + "/_next/" + m.group(0))
    for m in PUBLIC_FILE_RE.finditer(text):
        found.add(m.group(1))
    for m in NEXT_IMAGE_RE.finditer(text):
        found.add(next_image_original(m))
    out = set()
    for u in found:
        u = html.unescape(u).split("#")[0]
        if u.startswith("//") or u.startswith("/api/") or "/_next/image" in u:
            continue
        if re.search(r"\.(js|css|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|gif|ico|json|xml|txt|webmanifest|mp4|webm|pdf)(\?|$)", u):
            out.add(u.split("?")[0])
    return out


def webpack_lazy_chunks(js, prefix):
    """Rebuild lazy chunk file names from the webpack runtime (id -> name / hash maps)."""
    out = set()
    # e.g.  "static/chunks/"+(({123:"abc"})[e]||e)+"."+({123:"deadbeef",...})[e]+".js"
    for m in re.finditer(r'"static/chunks/"\+\(?(\(?\{[^{}]*\}\)?)?\[?e?\]?\|\|e\)?\+"\."\+(\{[^{}]*\})\[e\]\+"\.js"', js):
        names = dict(re.findall(r'(\d+):"([^"]+)"', m.group(1) or ""))
        for cid, h in re.findall(r'(\d+):"([0-9a-f]+)"', m.group(2)):
            out.add(f"{prefix}/_next/static/chunks/{names.get(cid, cid)}.{h}.js")
    for m in re.finditer(r'"static/chunks/"\+e\+"\."\+(\{[^{}]*\})\[e\]\+"\.js"', js):
        for cid, h in re.findall(r'(\d+):"([0-9a-f]+)"', m.group(1)):
            out.add(f"{prefix}/_next/static/chunks/{cid}.{h}.js")
    # css chunks:  "static/css/"+({...})[e]+".css"
    for m in re.finditer(r'"static/css/"\+(\{[^{}]*\})\[e\]\+"\.css"', js):
        for cid, h in re.findall(r'(\d+):"([0-9a-f]+)"', m.group(1)):
            out.add(f"{prefix}/_next/static/css/{h}.css")
    return out


# ---------------------------------------------------------------- crawl
def crawl_pages(seeds, admin=False):
    todo, seen, assets, api_paths = list(seeds), set(), set(), set()
    while todo:
        p = todo.pop(0)
        p = p.rstrip("/") or "/"
        if p in seen:
            continue
        seen.add(p)
        st, ct, data, final = fetch(BASE + p)
        if st == 0:
            LOG["failed"].append([p, data.decode(errors="replace")]); continue
        if "text/html" not in ct:
            continue
        text = data.decode("utf-8", errors="replace")
        is404 = p.startswith("/404-page")
        if st == 200 or is404:
            fp = os.path.join(SITE, "404.html") if is404 else local_path(p, is_page=True)
            save(fp, data)
            (LOG["admin_pages"] if admin else LOG["pages"]).append([p, st])
            print(("ADMIN " if admin else "PAGE  ") + p, st, flush=True)
        else:
            print("skip  " + p, st, flush=True)
            continue
        assets |= find_assets(text, "/admin" if admin else "")
        api_paths |= set(m.group(1) for m in API_RE.finditer(text))
        for m in LINK_RE.finditer(text):
            link = m.group(1)
            if admin != link.startswith("/admin"):
                continue
            if re.search(r"\.(png|jpe?g|webp|svg|ico|css|js|xml|txt|pdf|json)$", link) or link.startswith("/_next") or link.startswith("/admin/_next"):
                continue
            if link.rstrip("/") not in seen:
                todo.append(link)
    return seen, assets, api_paths


def fetch_assets(assets, prefix=""):
    done, queue, api_paths = set(), set(assets), set()
    while queue:
        batch = [a for a in queue if a not in done]
        queue = set()
        with cf.ThreadPoolExecutor(8) as ex:
            for a, (st, ct, data, _) in zip(batch, ex.map(lambda a: fetch(BASE + a), batch)):
                done.add(a)
                if st != 200:
                    LOG["failed"].append([a, st]); continue
                save(local_path(a), data)
                LOG["assets"].append(a)
                if a.endswith((".js", ".css")):
                    text = data.decode("utf-8", errors="replace")
                    pre = "/admin" if a.startswith("/admin/") else prefix
                    new = find_assets(text, pre) | (webpack_lazy_chunks(text, pre) if a.endswith(".js") else set())
                    if a.endswith(".css"):
                        for m in CSS_URL_RE.finditer(text):
                            u = m.group(1)
                            if u.startswith("data:"):
                                continue
                            if u.startswith("/"):
                                new.add(u.split("?")[0].split("#")[0])
                            else:
                                new.add(urllib.parse.urljoin(a, u).split("?")[0].split("#")[0])
                    api_paths |= set(m.group(1) for m in API_RE.finditer(text))
                    queue |= {n for n in new if n not in done}
        print(f"assets: {len(done)} done, {len(queue)} new", flush=True)
    return api_paths


def fetch_api(paths):
    """Fetch every GET API url. Templated paths (with ${...}) are expanded from list responses (slugs)."""
    got = {}
    concrete = sorted(p for p in paths if "${" not in p and not p.endswith("/"))
    templated = sorted(p for p in paths if "${" in p or p.endswith("/"))
    for p in concrete:
        u = p
        st, ct, data, _ = fetch(BASE + u)
        if st == 200 and "json" in ct:
            got[u] = data
    # common list endpoints with query variants the site uses
    for u in ["/api/v1/posts/public?limit=6", "/api/v1/posts/public?limit=30", "/api/v1/posts/public?featured=true&limit=2",
              "/api/v1/posts/public?limit=100", "/api/v1/posts/public"]:
        st, ct, data, _ = fetch(BASE + u)
        if st == 200 and "json" in ct:
            got[u] = data
    # slugs from list responses, for the detail endpoints
    slugs = {"posts": set(), "jobs": set(), "case-studies": set()}
    for u, data in got.items():
        try:
            j = json.loads(data)
        except Exception:
            continue
        for key, bucket in (("posts", "posts"), ("jobs", "jobs"), ("caseStudies", "case-studies"), ("case_studies", "case-studies")):
            for item in (j.get(key) or []) if isinstance(j, dict) else []:
                if isinstance(item, dict) and item.get("slug"):
                    slugs[bucket].add(item["slug"])
    for s in slugs["posts"]:
        for u in [f"/api/v1/posts/public/{s}"]:
            st, ct, data, _ = fetch(BASE + u)
            if st == 200 and "json" in ct: got[u] = data
    for s in slugs["jobs"]:
        st, ct, data, _ = fetch(BASE + f"/api/v1/jobs/{s}")
        if st == 200 and "json" in ct: got[f"/api/v1/jobs/{s}"] = data
    for s in slugs["case-studies"]:
        st, ct, data, _ = fetch(BASE + f"/api/v1/content/case-studies/{s}")
        if st == 200 and "json" in ct: got[f"/api/v1/content/case-studies/{s}"] = data
    for u, data in got.items():
        path, _, query = u.partition("?")
        save(local_path(path, query) + ".json", data)
        LOG["api"].append(u)
    return slugs, templated


# ---------------------------------------------------------------- portability rewrite
INJECT = '<script src="/portable.js"></script>'


def rewrite_pages():
    n = 0
    for root, _, files in os.walk(SITE):
        for f in files:
            if not f.endswith(".html"):
                continue
            fp = os.path.join(root, f)
            text = open(fp, encoding="utf-8", errors="replace").read()
            new = NEXT_IMAGE_RE.sub(lambda m: next_image_original(m), text)
            # a srcset of identical originals is harmless; keep it
            if INJECT not in new:
                new = new.replace("<head>", "<head>" + INJECT, 1) if "<head>" in new else re.sub(r"(<head[^>]*>)", r"\1" + INJECT, new, count=1)
            new = new.replace('href="https://sokrio.com/', 'href="/').replace('content="https://sokrio.com/', 'content="https://sokrio.com/')
            if new != text:
                save(fp, new.encode("utf-8")); n += 1
    print("rewrote", n, "html files")


def main():
    os.makedirs(SITE, exist_ok=True)
    st, ct, sm, _ = fetch(BASE + "/sitemap.xml")
    pages = list(SEED_PAGES)
    if st == 200:
        save(os.path.join(SITE, "sitemap.xml"), sm)
        pages += [urllib.parse.urlparse(u).path or "/" for u in re.findall(r"<loc>([^<]+)</loc>", sm.decode())]
    for extra in ("/robots.txt", "/favicon.ico", "/manifest.json", "/site.webmanifest"):
        st, ct, data, _ = fetch(BASE + extra)
        if st == 200:
            save(local_path(extra), data)

    print("== public pages")
    seen, assets, api1 = crawl_pages(pages)
    print("== public assets", len(assets))
    api2 = fetch_assets(assets)
    print("== api")
    slugs, templated = fetch_api(api1 | api2)
    # detail pages for every slug found in the API (blog posts, jobs, case studies not linked anywhere)
    more = [f"/blogs/{s}" for s in slugs["posts"]] + [f"/careers/{s}" for s in slugs["jobs"]] + [f"/results/{s}" for s in slugs["case-studies"]]
    more = [m for m in more if m not in seen]
    if more:
        _, a2, _ = crawl_pages(more)
        fetch_assets(a2)

    print("== admin frontend")
    _, admin_assets, admin_api = crawl_pages(ADMIN_SEED, admin=True)
    fetch_assets(admin_assets, "/admin")

    rewrite_pages()
    LOG["templated_api_seen"] = templated
    LOG["admin_api_seen"] = sorted(admin_api)
    LOG["copied_at"] = time.strftime("%Y-%m-%d %H:%M")
    with open(os.path.join(HERE, "..", "mirror-log.json"), "w", encoding="utf-8") as f:
        json.dump(LOG, f, indent=1)
    print("done:", len(LOG["pages"]), "pages,", len(LOG["admin_pages"]), "admin pages,", len(LOG["assets"]), "assets,", len(LOG["api"]), "api files,", len(LOG["failed"]), "failed")


if __name__ == "__main__":
    main()
