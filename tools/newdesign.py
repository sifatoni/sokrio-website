"""Put the NEW Sokrio design into the copy.

New-design pages (replace / add):
  /                          <- "Sokrio - Homepage Redesign.html"
  /dms                       <- "Sokrio - DMS.html"
  /executive-intelligence    <- "Sokrio---Executive-Intelligence-Radar-Pages/index.html" (EI page)
  /sokrio-radar              <- same file (Radar page)
All other pages (Features, Use Cases, Pricing, Results, Blogs, Careers, Contact, policies, 404, admin) stay as they are.
They only get an "Other Services" menu (Sokrio DMS, Executive Intelligence, Sokrio Radar) via /assets/other-services.js.

What this script does:
  - images inside the design files (base64) are saved as normal files in /assets/new/ (faster pages, same look)
  - links between pages become site paths (/, /dms, /executive-intelligence, /sokrio-radar, /results/...)
  - light/dark choice is shared with the old pages (localStorage "theme")
  - adds canonical + og:url for the current domain (tools/set_domain.py keeps them in sync), adds the pages to sitemap.xml
  - the old homepage is kept in tools/backup/ (not published)

Run after any change to the design files, and after mirror.py/pass2.py/fixes.py:
    python -I newdesign.py
Only the Python standard library is used.
"""
import base64, hashlib, os, re, shutil, datetime

TOOLS = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(TOOLS, "..", "site"))
DESIGN = os.path.abspath(os.path.join(TOOLS, "..", ".."))          # F:/General/Website changes
SRC = {
    "home": os.path.join(DESIGN, "Sokrio - Homepage Redesign.html"),
    "dms": os.path.join(DESIGN, "Sokrio - DMS.html"),
    "ei": os.path.join(DESIGN, "Sokrio---Executive-Intelligence-Radar-Pages", "index.html"),
}
ASSETS = os.path.join(SITE, "assets", "new")
BACKUP = os.path.join(TOOLS, "backup")
MARK = '<meta name="generator" content="sokrio-new-design">'
DOMAIN = (open(os.path.join(SITE, ".domain")).read().strip() if os.path.exists(os.path.join(SITE, ".domain")) else "https://sokrio.com")

EI_LOCAL = "Sokrio%20-%20Executive%20Intelligence%20%26%20Radar%20Pages.html"
LINKS = [
    (EI_LOCAL + "#executive-intelligence", "/executive-intelligence"), (EI_LOCAL + "#sokrio-radar", "/sokrio-radar"), (EI_LOCAL, "/executive-intelligence"),
    ("Sokrio%20-%20DMS.html", "/dms"), ("Sokrio%20-%20Homepage%20Redesign.html", "/"),
    ("https://sokrio-homepage.vercel.app/dms/", "/dms"), ("https://sokrio-homepage.vercel.app/", "/"),
    ("https://sokrio-executive-intelligence-radar.vercel.app/#executive-intelligence", "/executive-intelligence"),
    ("https://sokrio-executive-intelligence-radar.vercel.app/#sokrio-radar", "/sokrio-radar"),
    ("https://sokrio.com/results/", "/results/"),
]
EXT = {"image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg", "image/gif": "gif", "image/avif": "avif"}


def extract_images(h):
    """data:image/...;base64,...  ->  /assets/new/<hash>.<ext>"""
    os.makedirs(ASSETS, exist_ok=True)
    def rep(m):
        mime, b64 = m.group(1), m.group(2)
        if len(b64) < 2000 or mime not in EXT:
            return m.group(0)
        raw = base64.b64decode(b64)
        name = hashlib.sha1(raw).hexdigest()[:16] + "." + EXT[mime]
        fp = os.path.join(ASSETS, name)
        if not os.path.exists(fp):
            open(fp, "wb").write(raw)
        return "/assets/new/" + name
    return re.sub(r"data:(image/[a-z0-9+.-]+);base64,([A-Za-z0-9+/=]+)", rep, h)


def fix_links(h):
    for a, b in LINKS:
        h = h.replace('href="' + a, 'href="' + b)
    return h


def seo(h, path, title=None, desc=None):
    url = DOMAIN + path
    if title:
        h = re.sub(r"<title>.*?</title>", "<title>" + title + "</title>", h, count=1, flags=re.S)
    if desc:
        h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + desc + '">', h, count=1)
    t = re.search(r"<title>(.*?)</title>", h, re.S).group(1)
    d = re.search(r'<meta name="description" content="([^"]*)">', h).group(1)
    tags = (MARK + '\n<link rel="canonical" href="' + url + '">\n'
            '<meta property="og:type" content="website">\n<meta property="og:url" content="' + url + '">\n'
            '<meta property="og:title" content="' + t + '">\n<meta property="og:description" content="' + d + '">\n'
            '<meta name="twitter:card" content="summary_large_image">\n')
    return h.replace("<title>", tags + "<title>", 1)


def common(h):
    h = h.replace("'sokrio-theme'", "'theme'")             # share light/dark with the old pages
    return extract_images(fix_links(h))


# ---------- homepage sections that come from the admin data (Content -> Logos / Testimonials / Awards / FAQs)
# The admin saves these lists in site/api/v1/content/*.json (the same data the old pages read through portable.js).
# They are written into the homepage when this script runs, so the page needs no extra loading and works with no backend.
CONTENT = os.path.join(SITE, "api", "v1", "content")


def cms(name):
    import json
    fp = os.path.join(CONTENT, name + ".json")
    if not os.path.exists(fp):
        return None
    items = json.load(open(fp, encoding="utf-8")).get(name) or []
    return sorted(items, key=lambda x: (x.get("order", 0), x.get("createdAt", "")))


def local(url):
    """site path of an admin image URL (/images/x.webp or https://<domain>/images/x.webp)"""
    p = re.sub(r"^https?://[^/]+", "", url or "").split("?")[0]
    fp = os.path.join(SITE, *p.lstrip("/").split("/"))
    return fp if p.startswith("/") and os.path.isfile(fp) else None


def img_size(fp):
    """(width, height) of a webp / png / jpg / gif / svg file, or None"""
    import struct
    d = open(fp, "rb").read()
    try:
        if d[:4] == b"RIFF" and d[8:12] == b"WEBP":
            c = d[12:16]
            if c == b"VP8X":
                return 1 + int.from_bytes(d[24:27], "little"), 1 + int.from_bytes(d[27:30], "little")
            if c == b"VP8L":
                b = int.from_bytes(d[21:25], "little")
                return (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1
            if c == b"VP8 ":
                w, hh = struct.unpack("<HH", d[26:30])
                return w & 0x3FFF, hh & 0x3FFF
        if d[:8] == b"\x89PNG\r\n\x1a\n":
            return struct.unpack(">II", d[16:24])
        if d[:6] in (b"GIF87a", b"GIF89a"):
            return struct.unpack("<HH", d[6:10])
        if d[:2] == b"\xff\xd8":
            i = 2
            while i < len(d):
                while d[i] == 0xFF:
                    i += 1
                m = d[i]; i += 1
                ln = struct.unpack(">H", d[i:i + 2])[0]
                if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    hh, w = struct.unpack(">HH", d[i + 3:i + 7])
                    return w, hh
                i += ln
        t = d[:3000].decode("utf-8", "ignore")
        if "<svg" in t:
            vb = re.search(r'viewBox="[\d.\s-]*?([\d.]+)[\s,]+([\d.]+)"', t)
            if vb:
                return float(vb.group(1)), float(vb.group(2))
    except Exception:
        pass
    return None


def esc(s):
    import html
    return html.escape(str(s or ""), quote=True)


def cms_home(h):
    """replace the 4 sections of the design homepage with the admin's lists (a section is left as designed if its list is empty)"""
    done = []
    # logos: optically sized so wide and tall marks look equally heavy; the list is written twice for the endless scroll
    logos = [x for x in (cms("logos") or []) if x.get("logoUrl")]
    if logos:
        spans = []
        for x in logos:
            fp = local(x["logoUrl"])
            sz = img_size(fp) if fp else None
            r = (sz[0] / sz[1]) if sz and sz[1] else 2.0
            hh = min((3400 / r) ** .5, 54, 118 / r)
            w, hh = round(hh * r), round(hh)
            spans.append('<span><img src="%s" alt="%s" width="%d" height="%d" style="width:%dpx;height:%dpx"></span>'
                         % (esc(x["logoUrl"]), esc(x.get("altText") or x.get("name")), w, hh, w, hh))
        one = "".join(spans)
        h, n = re.subn(r'(<div class="lg-move">\s*).*?(\s*</div></div>)', lambda m: m.group(1) + one + one + m.group(2), h, count=1, flags=re.S)
        done.append("logos %d" % len(logos) if n else "logos: section NOT found")
    # testimonials (carousel) + one dot per person
    ts = [x for x in (cms("testimonials") or []) if x.get("quote")]
    if ts:
        figs = "\n".join(
            '      <figure class="tc%s" style="margin:0"><div class="ph"><img src="%s" alt="%s" loading="lazy"></div><div><blockquote>%s</blockquote><cite><b>%s</b>%s</cite></div></figure>'
            % (" on" if k == 0 else "", esc(x.get("avatarUrl")), esc(x.get("name")), esc(x["quote"]), esc(x.get("name")), esc(x.get("role")))
            for k, x in enumerate(ts))
        dots = '<i class="on"></i>' + "<i></i>" * (len(ts) - 1)
        h, n1 = re.subn(r'(<div class="tcar rv" id="tcar">\n).*?(\n\s*</div>\s*<div class="tdots" id="tdots">)', lambda m: m.group(1) + figs + m.group(2), h, count=1, flags=re.S)
        h, n2 = re.subn(r'(<div class="tdots" id="tdots">).*?(</div>)', lambda m: m.group(1) + dots + m.group(2), h, count=1, flags=re.S)
        done.append("testimonials %d" % len(ts) if n1 and n2 else "testimonials: section NOT found")
    # awards. Title format: "Name — what was won (year)". Image names ending in -white get a white tile.
    aw = [x for x in (cms("awards") or []) if x.get("imageUrl")]
    if aw:
        rows = []
        for k, x in enumerate(aw):
            t = (x.get("title") or "").strip()
            m = re.search(r"\s*\((\d{4})\)\s*$", t)
            yr = m.group(1) if m else ""
            t = t[:m.start()] if m else t
            parts = re.split(r"\s+[—–-]\s+", t, maxsplit=1)
            name, sub = parts[0].strip(), (parts[1].strip() if len(parts) > 1 else "")
            white = " white" if "-white" in x["imageUrl"] else ""
            rows.append('      <div class="ay rv" data-d="%d"><span class="yr">%s</span><div class="card"><div class="im%s"><img src="%s" alt="%s" loading="lazy"></div><p><b>%s</b><span>%s</span></p></div></div>'
                        % (min(k + 1, 6), esc(yr), white, esc(x["imageUrl"]), esc(x.get("altText") or name), esc(name), esc(sub)))
        h, n = re.subn(r'(<div class="aw-line">\n).*?(\n\s*</div>\s*<div class="trust2">)', lambda m: m.group(1) + "\n".join(rows) + m.group(2), h, count=1, flags=re.S)
        done.append("awards %d" % len(aw) if n else "awards: section NOT found")
    # FAQ (only the active ones; the first one starts open)
    fq = [x for x in (cms("faqs") or []) if x.get("question") and x.get("isActive", True)]
    if fq:
        items = "\n".join('      <details%s><summary>%s<i></i></summary><p>%s</p></details>' % (" open" if k == 0 else "", esc(x["question"]), esc(x.get("answer")))
                          for k, x in enumerate(fq))
        h, n = re.subn(r'(<div class="wrap faq">.*?<div class="rv" data-d="1">\n).*?(\n\s*</div>\s*</div>\s*</section>)', lambda m: m.group(1) + items + m.group(2), h, count=1, flags=re.S)
        done.append("faqs %d" % len(fq) if n else "faqs: section NOT found")
    print("  homepage admin data:", ", ".join(done) or "none")
    return h


def write(rel, h):
    # Notices & Banners from the admin
    h = h.replace("</body>", '<script src="/assets/notices.js?v=1" defer></script>\n</body>')
    fp = os.path.join(SITE, rel)
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    open(fp, "w", encoding="utf-8", newline="\n").write(h)
    left = re.findall(r'href="([^"#/][^"]*\.html[^"]*|https://sokrio-[^"]*)"', h)
    assert not left, (rel, left)
    print(f"  {rel:40s} {len(h.encode()) // 1024:5d} KB")


# ---------- keep the old homepage (first run only)
os.makedirs(BACKUP, exist_ok=True)
idx = os.path.join(SITE, "index.html")
if os.path.exists(idx) and MARK not in open(idx, encoding="utf-8").read():
    shutil.copy2(idx, os.path.join(BACKUP, "old-home-index.html"))
    print("old homepage saved to tools/backup/old-home-index.html")
rsc = os.path.join(SITE, "__rsc.txt")
if os.path.exists(rsc):   # old homepage navigation data: without it, old pages load the new homepage normally
    shutil.move(rsc, os.path.join(BACKUP, "old-home-__rsc.txt"))

print("new-design pages:")
# ---------- homepage
h = cms_home(common(open(SRC["home"], encoding="utf-8").read()))
write("index.html", seo(h, "/"))

# ---------- DMS
h = common(open(SRC["dms"], encoding="utf-8").read())
write("dms/index.html", seo(h, "/dms"))

# ---------- Executive Intelligence + Radar (one design file holds both pages)
src = open(SRC["ei"], encoding="utf-8").read()
src = src.replace('href="#executive-intelligence" data-go="ei"', 'href="/executive-intelligence"')
src = src.replace('href="#sokrio-radar" data-go="radar"', 'href="/sokrio-radar"')
old = "const fromHash = () => (location.hash.includes('radar') ? 'radar' : 'ei');"
assert old in src, "EI script changed: update newdesign.py"
src = src.replace(old, "const fromHash = () => (/radar/.test(location.pathname + location.hash) ? 'radar' : 'ei');")
src = common(src)
pages = dict(re.findall(r'<div class="page" id="page-(ei|radar)" data-title="([^"]+)"', src))
R_DESC = "Sokrio Radar reads what people say about your brand and your competitors on Facebook, YouTube, TikTok and Instagram, and tells you what to do next."
E_DESC = "Sokrio Executive Intelligence turns the sales data you already have in Sokrio DMS or your ERP into clear answers: what is happening, why, and where to act first."
ei = src.replace('<div class="page" id="page-ei"', '<div class="page active" id="page-ei"', 1)
write("executive-intelligence/index.html", seo(ei, "/executive-intelligence", pages["ei"], E_DESC))
ra = src.replace('<div class="page" id="page-radar"', '<div class="page active" id="page-radar"', 1)
m = re.search(r"fav\.href = key === 'radar' \? \"([^\"]+)\"", ra)
if m:
    ra = re.sub(r'<link rel="icon" href="[^"]*">', '<link rel="icon" href="' + m.group(1) + '">', ra, count=1)
write("sokrio-radar/index.html", seo(ra, "/sokrio-radar", pages["radar"], R_DESC))

# ---------- old pages: add the "Other Services" menu
js = open(os.path.join(SITE, "assets", "other-services.js"), "rb").read()
TAG = '<script src="/assets/other-services.js?v=' + hashlib.sha1(js).hexdigest()[:8] + '" defer></script>'   # ?v= changes when the file changes (hosts cache .js for a year)
TAG_RE = re.compile(r'<script src="/assets/other-services\.js[^"]*" defer></script>')
n = 0
for dp, dirs, fs in os.walk(SITE):
    rel = os.path.relpath(dp, SITE).replace("\\", "/")
    if rel.split("/")[0] in ("admin", "_next", "assets", "api", "images", "public"):
        continue
    for f in fs:
        if not f.endswith(".html"):
            continue
        fp = os.path.join(dp, f)
        t = open(fp, encoding="utf-8").read()
        if MARK in t or TAG in t or "</head>" not in t:
            continue
        nt = TAG_RE.sub(TAG, t) if TAG_RE.search(t) else t.replace("</head>", TAG + "</head>", 1)
        open(fp, "w", encoding="utf-8", newline="").write(nt); n += 1
print(f"Other Services menu added/updated on {n} old pages")

# ---------- sitemap
sm = os.path.join(SITE, "sitemap.xml")
s = open(sm, encoding="utf-8").read()
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
add = ""
for p in ("/dms", "/executive-intelligence", "/sokrio-radar"):
    if "<loc>" + DOMAIN + p + "</loc>" not in s:
        add += f"<url>\n<loc>{DOMAIN}{p}</loc>\n<lastmod>{now}</lastmod>\n<changefreq>monthly</changefreq>\n<priority>0.9</priority>\n</url>\n"
if add:
    s = s.replace("</urlset>", add + "</urlset>")
    open(sm, "w", encoding="utf-8", newline="").write(s)
print("sitemap:", "added new pages" if add else "already up to date")
print("images in /assets/new:", len(os.listdir(ASSETS)))
