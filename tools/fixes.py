"""Applies the fixes from website.docx to the copy in ../site.
Safe to run again (each fix checks whether it is already applied). Run it after any re-mirror:
    python -I fixes.py

Every change is made in all three places a Next.js page keeps it, so page and script stay in step:
  the server-rendered HTML, the page script (_next/static/chunks) and the saved API data (api/*.json).
"""
import glob
import json
import os
import re
import sys

SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site"))
REPORT = []


def p(*parts):
    return os.path.join(SITE, *parts)


def read(fp):
    return open(fp, encoding="utf-8").read()


def write(fp, text):
    tmp = fp + ".tmp"
    open(tmp, "w", encoding="utf-8", newline="").write(text)
    os.replace(tmp, fp)


def one(pattern):
    hits = glob.glob(p(*pattern.split("/")))
    if len(hits) != 1:
        sys.exit(f"expected one file for {pattern}, found {hits}")
    return hits[0]


def replace(fp, old, new, fix, count=None):
    t = read(fp)
    if new and new in t and old not in t:
        return 0          # already applied
    n = t.count(old)
    if n == 0 or (count is not None and n != count):
        sys.exit(f"[{fix}] {os.path.relpath(fp, SITE)}: expected {count or '>0'} x {old[:70]!r}, found {n}")
    write(fp, t.replace(old, new))
    REPORT.append(f"[{fix}] {os.path.relpath(fp, SITE)}: {n} change(s)")
    return n


def text_files(exts=(".html", ".txt", ".js", ".json")):
    for dp, _, fs in os.walk(SITE):
        for f in fs:
            if f.endswith(exts) and not f.endswith(".tmp"):
                yield os.path.join(dp, f)


def esc_html(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;").replace("'", "&#x27;")


HOME_JS = one("_next/static/chunks/app/page-*.js")
FEAT_JS = one("_next/static/chunks/app/features/page-*.js")
PRICE_JS = one("_next/static/chunks/app/pricing/page-*.js")
CONTACT_JS = one("_next/static/chunks/app/contact/page-*.js")
HOME_HTML, PRICE_HTML, CONTACT_HTML = p("index.html"), p("pricing", "index.html"), p("contact", "index.html")
# the new-design homepage (tools/newdesign.py) replaced the old one: apply the old-homepage fixes to the saved copy instead
if "sokrio-new-design" in open(HOME_HTML, encoding="utf-8").read():
    HOME_HTML = os.path.join(os.path.dirname(os.path.abspath(__file__)), "backup", "old-home-index.html")

# official links given by Sokrio (2026-12-03); the QR images in images/app-download encode exactly these
PLAY = {
    "app": ("https://play.google.com/store/apps/details?id=com.sokrio.sokrio_app&hl=en", "/images/app-download/qr-sokrio-app.png", "Sokrio App"),
    "retail": ("https://play.google.com/store/apps/details?id=com.sokrio.retailer&hl=en", "/images/app-download/qr-retail-app.png", "Smart Retailer"),
}
# earlier runs used the links without "&hl=en": bring them up to date
for fp in (HOME_JS, HOME_HTML):
    t = read(fp)
    nt = re.sub(r'(https://play\.google\.com/store/apps/details\?id=com\.sokrio\.(?:sokrio_app|retailer))(?=")', r"\1&hl=en", t)
    if fp.endswith(".html"):
        nt = nt.replace("&hl=en", "&amp;hl=en").replace("&amp;amp;hl=en", "&amp;hl=en")
    if nt != t:
        write(fp, nt); REPORT.append(f"[7 QR] {os.path.relpath(fp, SITE)}: Play links now end in &hl=en")

# ------------------------------------------------------------------ 1. pricing taglines (all three packages)
TAGLINES = [
    ("Get started with essential tools. Ideal for small teams with fundamental needs.",
     "Digitise outlet visits, routes and field reporting from day one."),
    ("A comprehensive solution for growing teams, offering",
     "Complete order and sales management for growing distribution teams."),
    ("Enjoy a simple, accessible sales platform, no cost or commitment",
     "Powerful features to scale your sales operations."),
]
for old, new in TAGLINES:
    for fp in (PRICE_JS, PRICE_HTML, p("api", "v1", "content", "pricing.json")) + tuple(glob.glob(p("pricing", "__rsc.txt"))):
        if old in read(fp) or new in read(fp):
            replace(fp, old, new, "1 pricing")

# ------------------------------------------------------------------ 3. footer social links
SOCIAL = [
    (r'https://facebook\.com/sokrio(?=["\\])', "https://www.facebook.com/sokriotech"),
    (r'https://linkedin\.com/company/sokrio(?=["\\])', "https://www.linkedin.com/company/sokrio-technologies-ltd/"),
    (r'https://youtube\.com/@sokrio(?=["\\])', "https://www.youtube.com/@sokriotechbd3335"),
]
for fp in text_files():
    t = read(fp)
    nt = t
    for pat, new in SOCIAL:
        nt = re.sub(pat, new, nt)
    if nt != t:
        write(fp, nt); REPORT.append(f"[3 social] {os.path.relpath(fp, SITE)}")

# ------------------------------------------------------------------ 4. Features hero carousel: steady auto-slide
replace(FEAT_JS,
        "(0,n.useEffect)(()=>{if(i)return;let e=setInterval(()=>{t(e=>(e+1)%d.length)},4500);return()=>clearInterval(e)},[i])",
        # one timer per slide: restarts after every change (auto or a dot click), never paused by hovering
        "(0,n.useEffect)(()=>{let i=setTimeout(()=>{t(e=>(e+1)%d.length)},4500);return()=>clearTimeout(i)},[e])",
        "4 carousel", 1)

# ------------------------------------------------------------------ 5. client logos: real logos only, correct names
LOGOS = [  # (id, file, brand) -- the logos on the new-design homepage (2026-12-03). The live admin data has a banner image,
           # Ispahani and a second Romania, so this list is kept here. Once the live admin's Logos list is correct,
           # this override can go and the admin list will be used as it is.
    ("logo-brand-" + s, "brand-" + s + ".webp", n) for s, n in (
        ("rupchanda", "Rupchanda"), ("fortune", "Fortune"), ("kings", "King's"), ("meizan", "Meizan"), ("veola", "Veola"), ("lucky", "Lucky"),
        ("aarong", "Aarong Dairy"), ("paragon", "Paragon"), ("romania", "Romania"), ("ahmed", "Ahmed"), ("alfa", "Alfa"),
        ("winpower", "Winpower"), ("kitty", "Kitty"), ("oilth", "Oilth"), ("rd", "RD"))
]
t = read(HOME_JS)
m = re.search(r'let c=\[\{id:"logo-beol".*?\}\];function TrustedBrandsSection', t)
new_arr = "let c=[" + ",".join('{id:"%s",src:"/images/logos/%s",alt:"%s Logo"}' % (i, f, b) for i, f, b in LOGOS) + "];function TrustedBrandsSection"
if m and m.group(0) != new_arr:
    write(HOME_JS, t[:m.start()] + new_arr + t[m.end():]); REPORT.append("[5 logos] page script fallback list")
fp = p("api", "v1", "content", "logos.json")
j = json.load(open(fp, encoding="utf-8"))
old_by_url = {x["logoUrl"]: x for x in j["logos"]}
new_logos = []
for order, (i, f, b) in enumerate(LOGOS):
    base = old_by_url.get("/images/logos/" + f, {"id": i, "createdAt": "2026-12-03T00:00:00.000Z"})
    new_logos.append({**base, "name": b, "logoUrl": "/images/logos/" + f, "altText": b + " Logo", "order": order})
ADMIN_OWNS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "cms")   # once the admin has saved a list, the admin's list wins
if os.path.exists(os.path.join(ADMIN_OWNS, "content-logos.json")):
    pass
elif [x["logoUrl"] for x in j["logos"]] != [x["logoUrl"] for x in new_logos] or any(a.get("name") != b.get("name") for a, b in zip(j["logos"], new_logos)):
    j["logos"] = new_logos
    write(fp, json.dumps(j, ensure_ascii=False, separators=(",", ":"))); REPORT.append("[5 logos] api logos.json")
# server-rendered marquee (list shown twice for the loop)
h = read(HOME_HTML)
items = re.findall(r'<div class="[^"]*"[^>]*><img[^>]*src="/images/logos/[^"]+"[^>]*/></div>', h)
if items:
    tpl = items[0]
    first = h.index(items[0])
    last = h.rindex(items[-1]) + len(items[-1])
    def logo_html(f, b):
        x = re.sub(r'src="/images/logos/[^"]+"', f'src="/images/logos/{f}"', tpl)
        return re.sub(r'alt="[^"]*"', f'alt="{esc_html(b)} Logo"', x)
    block = "".join(logo_html(f, b) for _, f, b in LOGOS) * 2
    if h[first:last] != block:
        write(HOME_HTML, h[:first] + block + h[last:]); REPORT.append(f"[5 logos] index.html marquee ({len(items)} -> {len(LOGOS) * 2})")
else:
    sys.exit("[5 logos] marquee markup not found")

# ------------------------------------------------------------------ 6. SFA features: TA/DA + Field Force Tracking
WALLET = [("path", {"d": "M21 12V7H5a2 2 0 0 1 0-4h14v4"}), ("path", {"d": "M3 5v14a2 2 0 0 0 2 2h16v-5"}), ("path", {"d": "M18 12a2 2 0 0 0 0 4h4v-4Z"})]
TARGET = [("circle", {"cx": "12", "cy": "12", "r": "7"}), ("circle", {"cx": "12", "cy": "12", "r": "3"}), ("line", {"x1": "12", "y1": "2", "x2": "12", "y2": "5"}),
          ("line", {"x1": "12", "y1": "19", "x2": "12", "y2": "22"}), ("line", {"x1": "2", "y1": "12", "x2": "5", "y2": "12"}), ("line", {"x1": "19", "y1": "12", "x2": "22", "y2": "12"})]
SVG_OPEN_JS = '(0,s.jsxs)("svg",{width:"15",height:"15",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",children:['
SVG_OPEN_HTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
def svg_js(parts): return SVG_OPEN_JS + ",".join('(0,s.jsx)("%s",{%s})' % (tag, ",".join('%s:"%s"' % (k, v) for k, v in a.items())) for tag, a in parts) + "]})"
def svg_html(parts): return SVG_OPEN_HTML + "".join("<%s %s></%s>" % (tag, " ".join('%s="%s"' % (k, v) for k, v in a.items()), tag) for tag, a in parts) + "</svg>"
replace(HOME_JS, '"PJP & Route Plan","Outlet Mapping & Visit","Promotion Management","Order Capture","Performance Monitoring"',
        '"PJP & Route Plan","Outlet Mapping & Visit","TA/DA Allowance Management","Field Force Tracking","Performance Monitoring"', "6 SFA", 1)
replace(HOME_JS, 'function PillIcon(e){let{name:t}=e,i=t.toLowerCase();return i.includes("pjp")',
        'function PillIcon(e){let{name:t}=e,i=t.toLowerCase();return i.includes("allowance")?' + svg_js(WALLET)
        + ':"field force tracking"===i?' + svg_js(TARGET) + ':i.includes("pjp")', "6 SFA", 1)
h = read(HOME_HTML)
for old_name, new_name, new_svg in (("Promotion Management", "TA/DA Allowance Management", WALLET), ("Order Capture", "Field Force Tracking", TARGET)):
    k = h.find(">" + old_name + "</span>")
    if k < 0:
        continue
    s0 = h.rfind("<svg", 0, k); s1 = h.index("</svg>", s0) + 6
    h = h[:s0] + svg_html(new_svg) + h[s1:k] + ">" + new_name + "</span>" + h[k + len(old_name) + 8:]
    REPORT.append(f"[6 SFA] index.html pill: {old_name} -> {new_name}")
write(HOME_HTML, h)

# ------------------------------------------------------------------ 7. app download: real QR codes + Google Play links
def ternary(key):
    i = {"url": 0, "qr": 1, "name": 2}[key]
    return '"retail"===l.id?"%s":"%s"' % (PLAY["retail"][i], PLAY["app"][i])
CTA_JS_OLD = '(0,s.jsx)("div",{className:"app-download-cta",style:{display:"flex",alignItems:"center"},children:(0,s.jsx)("img",{src:"/images/figma/app-download-qr-stores.webp",alt:"Scan QR code or download Sokrio App on Google Play and App Store",width:260,height:98,style:{width:"260px",height:"auto",display:"block"},loading:"lazy",decoding:"async"})})'
CTA_JS_NEW = ('(0,s.jsxs)("div",{className:"app-download-cta",style:{display:"flex",alignItems:"center",gap:"16px",flexWrap:"wrap"},children:['
              '(0,s.jsx)("a",{href:' + ternary("url") + ',target:"_blank",rel:"noopener noreferrer","aria-label":"retail"===l.id?"Open Smart Retailer on Google Play":"Open Sokrio App on Google Play",style:{display:"block",lineHeight:"0"},'
              'children:(0,s.jsx)("img",{src:' + ternary("qr") + ',alt:"retail"===l.id?"QR code: Smart Retailer on Google Play":"QR code: Sokrio App on Google Play",width:96,height:96,style:{width:"96px",height:"96px",display:"block",background:"#fff",borderRadius:"8px"},loading:"lazy",decoding:"async"})}),'
              '(0,s.jsx)("a",{href:' + ternary("url") + ',target:"_blank",rel:"noopener noreferrer",style:{display:"block",lineHeight:"0"},'
              'children:(0,s.jsx)("img",{src:"/images/app-download/google-play-badge.webp",alt:"Get it on Google Play",width:150,height:48,style:{width:"150px",height:"auto",display:"block"},loading:"lazy",decoding:"async"})})]})')
replace(HOME_JS, CTA_JS_OLD, CTA_JS_NEW, "7 QR", 1)
url, qr, _ = PLAY["app"]
CTA_HTML_OLD = '<div class="app-download-cta" style="display:flex;align-items:center"><img src="/images/figma/app-download-qr-stores.webp" alt="Scan QR code or download Sokrio App on Google Play and App Store" width="260" height="98" style="width:260px;height:auto;display:block" loading="lazy" decoding="async"/></div>'
url = url.replace("&", "&amp;")
CTA_HTML_NEW = (f'<div class="app-download-cta" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">'
                f'<a href="{url}" target="_blank" rel="noopener noreferrer" aria-label="Open Sokrio App on Google Play" style="display:block;line-height:0">'
                f'<img src="{qr}" alt="QR code: Sokrio App on Google Play" width="96" height="96" style="width:96px;height:96px;display:block;background:#fff;border-radius:8px" loading="lazy" decoding="async"/></a>'
                f'<a href="{url}" target="_blank" rel="noopener noreferrer" style="display:block;line-height:0">'
                f'<img src="/images/app-download/google-play-badge.webp" alt="Get it on Google Play" width="150" height="48" style="width:150px;height:auto;display:block" loading="lazy" decoding="async"/></a></div>')
replace(HOME_HTML, CTA_HTML_OLD, CTA_HTML_NEW, "7 QR", 1)
# the per-tab "qr" fields in the script point at the fake QR picture too
t = read(HOME_JS)
nt = t.replace('qr:"/images/figma/qr-code.webp",qrAlt:"Sokrio SR App QR Code"', f'qr:"{PLAY["app"][1]}",qrAlt:"Sokrio App QR Code"') \
      .replace('qr:"/images/figma/qr-code.webp",qrAlt:"Sokrio Manager App QR Code"', f'qr:"{PLAY["app"][1]}",qrAlt:"Sokrio App QR Code"')
nt = re.sub(r'qr:"/images/figma/qr-code\.webp",qrAlt:"([^"]*Retail[^"]*)"', f'qr:"{PLAY["retail"][1]}",qrAlt:"Smart Retailer QR Code"', nt)
if nt != t:
    write(HOME_JS, nt); REPORT.append("[7 QR] per-tab qr fields")

# ------------------------------------------------------------------ 8. real client testimonials
TESTI = [
    ("Sokrio's team connects deeply with our field challenges and solves them with care and precision. Their responsiveness and commitment to future-focused improvements truly set them apart.",
     "Syed Jahangir Alam", "Sales Admin and GTM, Bangladesh Edible Oil Ltd.", "/images/testimonials/syed-jahangir-alam.webp"),
    ("Sokrio is, in my opinion, the best sales automation platform in Bangladesh. Within just six months, it helped us grow monthly outlet additions by 100 and improved memo generation by up to 10%.",
     "Kazi Akidul Islam", "Assistant Manager, MIS and Sales Operations, Fair Foods & Lifestyle", "/images/testimonials/kazi-akidul-islam.webp"),
    ("We're amazed at how easily our field team adopted Sokrio. It's fast, user-friendly, and backed by a highly responsive support team. A truly market-leading solution.",
     "Ismail Hossain", "Head of HR & Admin, Winpower Group", "/images/testimonials/ismail-hossain.webp"),
]
t = read(HOME_JS)
m = re.search(r'let y=\[\{quote:".*?\}\];function TestimonialsSection', t)
new_y = "let y=[" + ",".join("{quote:%s,name:%s,role:%s,src:%s}" % tuple(json.dumps(v) for v in x) for x in TESTI) + "];function TestimonialsSection"
if m and m.group(0) != new_y:
    write(HOME_JS, t[:m.start()] + new_y + t[m.end():]); REPORT.append("[8 testimonials] page script fallback")
fp = p("api", "v1", "content", "testimonials.json")
j = json.load(open(fp, encoding="utf-8"))
old = j["testimonials"]
new = [{**(old[k] if k < len(old) else {}), "quote": q, "name": n, "role": r, "avatarUrl": a, "rating": 5, "order": k} for k, (q, n, r, a) in enumerate(TESTI)]
if old != new and not os.path.exists(os.path.join(ADMIN_OWNS, "content-testimonials.json")):
    j["testimonials"] = new
    write(fp, json.dumps(j, ensure_ascii=False, separators=(",", ":"))); REPORT.append("[8 testimonials] api testimonials.json")
h = read(HOME_HTML)
# cards carry inline styles, so match tags with any attributes; each card is processed in order
starts = [mm.start() for mm in re.finditer(r'<div class="testimonial-card"', h)]
if len(starts) != 3:
    sys.exit(f"[8 testimonials] expected 3 cards in index.html, found {len(starts)}")
end = h.index("</section>", starts[-1])
parts = [h[s:e] for s, e in zip(starts, starts[1:] + [end])]
new_parts = []
for card, (q, n, r, a) in zip(parts, TESTI):
    c = re.sub(r'(<p class="testimonial-quote"[^>]*>).*?(</p>)', lambda mm: mm.group(1) + esc_html(q) + mm.group(2), card, count=1)
    c = re.sub(r'<img src="[^"]*" alt="[^"]*"', f'<img src="{a}" alt="{esc_html(n)} avatar"', c, count=1)
    c = re.sub(r'(<div class="testimonial-name"[^>]*>).*?(</div>)', lambda mm: mm.group(1) + esc_html(n) + mm.group(2), c, count=1)
    c = re.sub(r'(<div class="testimonial-role"[^>]*>).*?(</div>)', lambda mm: mm.group(1) + esc_html(r) + mm.group(2), c, count=1)
    new_parts.append(c)
if new_parts != parts:
    write(HOME_HTML, h[:starts[0]] + "".join(new_parts) + h[end:]); REPORT.append("[8 testimonials] index.html cards")

# ------------------------------------------------------------------ 9. Google Map on the Contact page
MAP = "https://maps.google.com/maps?q=Sokrio%20Technologies%20Ltd.%2C%20House%208%2C%20Road%202%2FB%2C%20Sector%204%2C%20Uttara%2C%20Dhaka%201230&z=16&output=embed"
ADDR = "House: 8, Road: 2/B, Sector: 4, Uttara, Dhaka-1230"
MAP_JS = ('(0,n.jsx)("section",{className:"contact-map-section","aria-label":"Sokrio office location",style:{padding:"0 0 80px"},children:'
          '(0,n.jsxs)("div",{className:"contact-map-inner",style:{maxWidth:"1200px",margin:"0 auto",padding:"0 24px"},children:['
          '(0,n.jsx)("h2",{className:"contact-map-title",style:{fontFamily:"Roboto, sans-serif",fontWeight:"700",fontSize:"28px",margin:"0 0 8px"},children:"Visit Our Office"}),'
          '(0,n.jsx)("p",{className:"contact-map-address",style:{fontFamily:"Roboto, sans-serif",fontSize:"15px",margin:"0 0 20px",opacity:"0.8"},children:"' + ADDR + '"}),'
          '(0,n.jsx)("div",{className:"contact-map-frame",style:{borderRadius:"20px",overflow:"hidden",border:"1px solid rgba(127, 127, 127, 0.25)",boxShadow:"0 20px 50px -20px rgba(0, 0, 0, 0.45)"},children:'
          '(0,n.jsx)("iframe",{title:"Sokrio Technologies Ltd. office on Google Maps",src:"' + MAP + '",width:"100%",height:"420",style:{border:"0",display:"block",width:"100%",height:"420px"},loading:"lazy",referrerPolicy:"no-referrer-when-downgrade",allowFullScreen:!0})})]})}),')
replace(CONTACT_JS, '(0,n.jsx)(ContactPageContent,{}),(0,n.jsx)(h.Z,', '(0,n.jsx)(ContactPageContent,{}),' + MAP_JS + '(0,n.jsx)(h.Z,', "9 map", 1)
MAP_HTML = ('<section class="contact-map-section" aria-label="Sokrio office location" style="padding:0 0 80px">'
            '<div class="contact-map-inner" style="max-width:1200px;margin:0 auto;padding:0 24px">'
            '<h2 class="contact-map-title" style="font-family:Roboto, sans-serif;font-weight:700;font-size:28px;margin:0 0 8px">Visit Our Office</h2>'
            '<p class="contact-map-address" style="font-family:Roboto, sans-serif;font-size:15px;margin:0 0 20px;opacity:0.8">' + ADDR + '</p>'
            '<div class="contact-map-frame" style="border-radius:20px;overflow:hidden;border:1px solid rgba(127, 127, 127, 0.25);box-shadow:0 20px 50px -20px rgba(0, 0, 0, 0.45)">'
            '<iframe title="Sokrio Technologies Ltd. office on Google Maps" src="' + MAP.replace("&", "&amp;") + '" width="100%" height="420" style="border:0;display:block;width:100%;height:420px" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowfullscreen=""></iframe>'
            '</div></div></section>')
replace(CONTACT_HTML, '</form></div></div></section><footer', '</form></div></div></section>' + MAP_HTML + '<footer', "9 map", 1)

# ------------------------------------------------------------------ 10. blog: show only CMS posts, right article, 404s, redirects
import shutil
API_POSTS = p("api", "v1", "posts", "public")


def clean_slug(s):
    # the CMS saved "/what-is-..." (and could save "blogs/..."): keep only the bare slug
    s = (s or "").strip().strip("/")
    return re.sub(r"^blogs/+", "", s).strip("/")


def local_url(u):
    return re.sub(r"^https?://(www\.)?sokrio\.com(?=/)", "", u or "")


# 10a. data: clean slugs + local image paths in every saved post list
lists = sorted(glob.glob(p("api", "v1", "posts", "public@*.json")) + glob.glob(p("api", "v1", "posts", "public.json")))
for fp in lists:
    j = json.load(open(fp, encoding="utf-8"))
    changed = False
    for post in j.get("posts", []):
        for k, fn in (("slug", clean_slug), ("featuredImage", local_url)):
            if post.get(k) and fn(post[k]) != post[k]:
                post[k] = fn(post[k]); changed = True
    if changed:
        write(fp, json.dumps(j, ensure_ascii=False, separators=(",", ":"))); REPORT.append(f"[10 blog] slugs/images cleaned in {os.path.basename(fp)}")
full = max(lists, key=lambda f: len(json.load(open(f, encoding="utf-8")).get("posts", [])))
POSTS = json.load(open(full, encoding="utf-8"))["posts"]
CMS_SLUGS = [x["slug"] for x in POSTS]
feat_fp = p("api", "v1", "posts", "public@featured=true&limit=2.json")
FEATURED = json.load(open(feat_fp, encoding="utf-8"))["posts"] if os.path.exists(feat_fp) else []
FEATURED_SLUGS = [x["slug"] for x in FEATURED]
# 10b. article data for each CMS post (the live API answers 404 because of the saved "/slug")
for post in POSTS:
    fp = os.path.join(API_POSTS, post["slug"] + ".json")
    body = json.dumps({"success": True, "post": post}, ensure_ascii=False, separators=(",", ":"))
    if not os.path.exists(fp) or read(fp) != body:
        write(fp, body); REPORT.append(f"[10 blog] article data saved: {post['slug']}")
    nf = os.path.join(API_POSTS, post["slug"] + ".404.json")
    if os.path.exists(nf):
        os.remove(nf)

# 10c. scripts
def js_obj(d):
    return "{" + ",".join(f"{k}:{json.dumps(v, ensure_ascii=False)}" for k, v in d.items()) + "}"
def excerpt(post):
    return post.get("excerpt") or (re.sub(r"<[^>]*>?", " ", post.get("content") or "")[:120] + "..." if post.get("content") else "")
FEAT_ROWS = [{"id": x["id"], "slug": x["slug"], "title": x["title"], "excerpt": excerpt(x), "image": x.get("featuredImage") or "/images/blogs/featured-market-basket.webp"} for x in FEATURED[:2]]
BLOGS_JS = one("_next/static/chunks/app/blogs/page-*.js")
ARTICLE_JS = one("_next/static/chunks/app/blogs/[[]slug[]]/page-*.js")
GRID_JS_FILES = [f for f in glob.glob(p("_next", "static", "chunks", "*.js")) + [BLOGS_JS] if "function BlogsGridSection" in read(f) or "function CareerBlogsSection" in read(f)]

t = read(BLOGS_JS)
nt = re.sub(r'let g=\[\{id:"[^"]*",slug:.*?\}\];(?=function )', "let g=[" + ",".join(js_obj(r) for r in FEAT_ROWS) + "];", t, count=1, flags=re.S)
nt = nt.replace('"/api/v1/posts/public?featured=true&limit=2");if(e&&s.success&&Array.isArray(s.posts)&&s.posts.length>=2)',
                '"/api/v1/posts/public?featured=true&limit=2");if(e&&s.success&&Array.isArray(s.posts)&&s.posts.length>=1)')
nt = nt.replace("image:e.featuredImage||g[t%g.length].image", 'image:e.featuredImage||(g[t%g.length]||{}).image||"/images/blogs/featured-market-basket.webp"')
if nt != t:
    write(BLOGS_JS, nt); REPORT.append("[10 blog] list page: featured area uses CMS posts only")
feat_set = "new Set([" + ",".join(json.dumps(s) for s in FEATURED_SLUGS) + "])"
for fp in GRID_JS_FILES:
    t = read(fp)
    nt = re.sub(r'=\[\{id:"awards",slug:"sokrios-innovation.*?\}\](?=,\w=new Set\(|,\w=new Set|;function |\],)', "=[]", t, flags=re.S)
    nt = nt.replace('new Set(["smarter-sales-with-sokrios-market-basket-analysis","boost-fmcg-sales-with-sokrios-advanced-analytics"])', feat_set)
    nt = re.sub(r'(\w)=e\.length>0\?e:(\w)\.posts', r'\1=e', nt)                     # grid: no repeat of featured posts
    nt = re.sub(r'let a=(\w)\[(\w)%\1\.length\]\|\|\1\[0\];', r'let a=\1[\2%\1.length]||\1[0]||{};', nt)
    nt = nt.replace('"/api/v1/posts/public?limit=6");if(e&&i.success&&Array.isArray(i.posts)&&i.posts.length>=6)',
                    '"/api/v1/posts/public?limit=6");if(e&&i.success&&Array.isArray(i.posts)&&i.posts.length>=1)')
    nt = re.sub(r'image:e\.featuredImage\|\|(\w\.t)\[i%\1\.length\]\.image', r'image:e.featuredImage||(\1[i%\1.length]||{}).image||"/images/blogs/blog-awards.png"', nt)
    if nt != t:
        write(fp, nt); REPORT.append(f"[10 blog] {os.path.relpath(fp, SITE)}: built-in old posts removed")
t = read(ARTICLE_JS)
# (braces kept: the next statement starts with "let", which needs them)
nt = t.replace("if(e&&t.success&&t.post)b(t.post);else{let t=h.find(e=>e.slug===o||e.id===o);t&&e&&b(t)}",
               "if(e&&t.success&&t.post)b(t.post);else{e&&b(null)}")                     # no match -> "Article Not Found"
nt = nt.replace("else{let t=h.filter(e=>e.slug!==o&&e.id!==o);e&&v(t.slice(0,3))}", "else{e&&v([])}")
nt = nt.replace("else e&&b(null)let ", "else{e&&b(null)}let ").replace("else e&&v([])}", "else{e&&v([])}}")  # repair an earlier run
nt = nt.replace("catch(i){let t=h.find(e=>e.slug===o||e.id===o)||h[0];if(e){b(t);let e=h.filter(e=>e.id!==t.id&&e.slug!==t.slug);v(e.slice(0,3))}}",
                "catch(i){e&&(b(null),v([]))}")
if nt != t:
    write(ARTICLE_JS, nt); REPORT.append("[10 blog] article page: no fallback to another post")

# 10d. server-rendered HTML of the list page and the careers pages
def feat_row_html(row, idx):
    tone = "is-light" if idx % 2 == 0 else "is-dark is-media-first"
    arrow = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"></path></svg>'
    return (f'<article class="blogs-featured-row scroll-reveal  {tone}"><div class="blogs-featured-copy"><h2>{esc_html(row["title"])}</h2>'
            f'<p>{esc_html(row["excerpt"])}</p><a class="blogs-featured-read" href="/blogs/{row["slug"]}">Read More{arrow}</a></div>'
            f'<div class="blogs-featured-media"><img src="{esc_html(row["image"])}" alt="{esc_html(row["title"])}"/></div></article>')
fp = p("blogs", "index.html")
h = read(fp)
i = h.index('<section class="blogs-featured"'); k = h.index(">", i) + 1; e = h.index("</section>", i)
h = h[:k] + "".join(feat_row_html(r, n) for n, r in enumerate(FEAT_ROWS)) + h[e:]
write(fp, h)
CARD = re.compile(r'<a class="blog-grid-card-link".*?</article></a>', re.S)
for fp in [p("blogs", "index.html")] + glob.glob(p("careers", "index.html")) + glob.glob(p("careers", "*", "index.html")):
    h = read(fp)
    nh = CARD.sub("", h)
    if nh != h:
        write(fp, nh); REPORT.append(f"[10 blog] {os.path.relpath(fp, SITE)}: old post cards removed")

# 10e. old posts: 301 redirects listed in tools/redirects.txt, every other non-CMS post -> 404
REDIRECTS = [tuple(l.split()) for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "redirects.txt"), encoding="utf-8")
             if l.strip() and not l.startswith("#")]
def stub(target):
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved | Sokrio</title>'
            f'<meta name="robots" content="noindex"><link rel="canonical" href="{target}">'
            f'<meta http-equiv="refresh" content="0; url={target}"><script>location.replace("{target}"+location.hash)</script></head>'
            f'<body><p>This page has moved: <a href="{target}">{target}</a></p></body></html>')
redirected = {}
for src, dst in REDIRECTS:
    d = p(*src.strip("/").split("/"))
    os.makedirs(d, exist_ok=True)
    for f in os.listdir(d):
        if f != "index.html":
            os.remove(os.path.join(d, f))
    if not os.path.exists(os.path.join(d, "index.html")) or read(os.path.join(d, "index.html")) != stub(dst):
        write(os.path.join(d, "index.html"), stub(dst)); REPORT.append(f"[10 blog] redirect {src} -> {dst}")
    redirected[src] = dst
for d in glob.glob(p("blogs", "*")):
    slug = os.path.basename(d)
    if os.path.isdir(d) and slug not in CMS_SLUGS and "/blogs/" + slug not in redirected:
        shutil.rmtree(d); REPORT.append(f"[10 blog] removed old post (now 404): /blogs/{slug}")
for f in glob.glob(os.path.join(API_POSTS, "*.404.json")):
    if os.path.basename(f)[:-9] not in CMS_SLUGS:
        os.remove(f)
# hosting rules for the redirects
ht = p(".htaccess"); t = read(ht)
# same format as the admin writes (site/api/_cms/seo-more.js): the exact address, with or without a trailing /
block = "# blog redirects (tools/redirects.txt)\n" + "".join("RedirectMatch 301 ^" + s.replace(".", "\\.") + f"/?$ {d}\n" for s, d in REDIRECTS)
t2 = re.sub(r"# blog redirects \(tools/redirects\.txt\)\n((?:Redirect|RedirectMatch) 301 [^\n]*\n)*", "", t).rstrip("\n") + "\n\n" + block
if t2 != t:
    write(ht, t2); REPORT.append("[10 blog] .htaccess redirects")
vj = p("vercel.json"); v = json.load(open(vj, encoding="utf-8"))
want = [{"source": s, "destination": d, "permanent": True} for s, d in REDIRECTS]
if v.get("redirects") != want:
    v["redirects"] = want; write(vj, json.dumps(v, indent=2) + "\n"); REPORT.append("[10 blog] vercel.json redirects")

# 10f. the new article's page head (the live server could not find the post, so it wrote the generic blog title)
for post in POSTS:
    fp = p("blogs", post["slug"], "index.html")
    if not os.path.exists(fp):
        continue
    title = post.get("metaTitle") or (post["title"] + " | Sokrio Blog")
    desc = post.get("metaDescription") or excerpt(post)
    img = "https://sokrio.com" + post["featuredImage"] if (post.get("featuredImage") or "").startswith("/") else post.get("featuredImage")
    for f in (fp, os.path.join(os.path.dirname(fp), "__rsc.txt")):
        if not os.path.exists(f):
            continue
        t = read(f)
        if f.endswith(".html"):
            nt = re.sub(r"<title>[^<]*</title>", "<title>" + esc_html(title) + "</title>", t, count=1)
            nt = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + esc_html(desc), nt, count=1)
            nt = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + esc_html(title), nt, count=1)
            nt = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + esc_html(desc), nt, count=1)
            if img and 'property="og:image"' not in nt:
                nt = re.sub(r'(<meta property="og:description" content="[^"]*"/>)', lambda m: m.group(1) + f'<meta property="og:image" content="{esc_html(img)}"/>', nt, count=1)
            # the same head is repeated inside the page's embedded navigation data
            nt = nt.replace("Field Sales \\u0026 Distribution Blog | Sokrio", json.dumps(title)[1:-1])
        else:
            nt = t.replace("Field Sales \\u0026 Distribution Blog | Sokrio", json.dumps(title)[1:-1]).replace("Field Sales & Distribution Blog | Sokrio", json.dumps(title)[1:-1])
        nt = nt.replace("Strategic guides and operational insights on sales force automation and FMCG distribution.", json.dumps(desc)[1:-1] if not f.endswith(".html") else desc.replace('"', "&quot;"))
        if nt != t:
            write(f, nt); REPORT.append(f"[10 blog] page title/description: {os.path.relpath(f, SITE)}")

# 10g. sitemap: CMS posts only
sm = p("sitemap.xml"); t = read(sm)
def keep(m):
    loc = re.search(r"<loc>https?://[^/]+(/[^<]*)</loc>", m.group(0))
    path = loc.group(1) if loc else ""
    return "" if path.startswith("/blogs/") and path[7:] not in CMS_SLUGS else m.group(0)
nt = re.sub(r"<url>.*?</url>\n?", keep, t, flags=re.S)
for post in POSTS:
    if f"/blogs/{post['slug']}</loc>" not in nt:
        nt = nt.replace("</urlset>", f"<url>\n<loc>https://sokrio.com/blogs/{post['slug']}</loc>\n<lastmod>{post.get('updatedAt', '')}</lastmod>\n<changefreq>monthly</changefreq>\n<priority>0.7</priority>\n</url>\n</urlset>")
if nt != t:
    write(sm, nt); REPORT.append("[10 blog] sitemap.xml: old posts out, CMS posts in")

# ------------------------------------------------------------------ 11. full-site audit (2026-12-03)
import html as _html


def subs(files, pairs, fix, regex=False):
    """Apply (old, new) pairs to each file; pairs already applied are skipped, so this is safe to re-run."""
    for fp in files:
        t = read(fp); nt = t
        for old, new in pairs:
            nt = re.sub(old, new, nt) if regex else nt.replace(old, new)
        if nt != t:
            write(fp, nt); REPORT.append(f"[{fix}] {os.path.relpath(fp, SITE)}")


def public_files(exts=(".html", ".txt", ".js", ".json")):
    adm = p("admin") + os.sep
    return [f for f in text_files(exts) if not f.startswith(adm)]


def chunk_with(*needles):
    hits = [f for f in glob.glob(p("_next", "static", "chunks", "**", "*.js"), recursive=True)
            if all(n in read(f) for n in needles)]
    if len(hits) != 1:
        sys.exit(f"expected one chunk with {needles}, found {hits}")
    return hits[0]


# 11A. Privacy Policy page showed WordPress's sample text ("Suggested text: ..."), while the real
#      SOKRIO Data Privacy Policy sat at the bottom of the Refund Policy page. Move it where it belongs.
PRIV_JS = chunk_with("function PrivacyPolicyPageContent")
REF_JS = chunk_with("function RefundPolicyPageContent")
JS_START = '(0,i.jsxs)("div",{className:"privacy-block",children:[(0,i.jsx)("h2",{children:"SOKRIO Data Privacy Policy"})'
JS_END = ']})}),(0,i.jsx)(c,{})]})}'
JS_BOX = 'className:"privacy-policy-container",children:['
r = read(REF_JS); s = r.find(JS_START)
if s > 0:
    e = r.find(JS_END, s); seg = r[s:e]
    assert r[s - 1] == "," and e > s, "refund chunk layout changed"
    pv = read(PRIV_JS); f0 = pv.find("function PrivacyPolicyPageContent")
    a = pv.find(JS_BOX, f0) + len(JS_BOX); b = pv.find(JS_END, a)
    assert a > len(JS_BOX) and b > a, "privacy chunk layout changed"
    write(PRIV_JS, pv[:a] + seg + pv[b:])
    write(REF_JS, r[:s - 1] + r[e:])
    REPORT.append("[11A privacy] page scripts: Data Privacy Policy moved from Refund to Privacy page")
H_START = '<div class="privacy-block"><h2>SOKRIO Data Privacy Policy</h2>'
H_END = '</div></section>'
H_BOX = '<div class="privacy-policy-container">'
RH, PH = p("refund-policy", "index.html"), p("privacy-policy", "index.html")
r = read(RH); s = r.find(H_START)
if s > 0:
    e = r.find(H_END, s); seg = r[s:e]
    pv = read(PH); a = pv.find(H_BOX) + len(H_BOX); b = pv.find(H_END, a)
    assert a > len(H_BOX) and b > a, "privacy page layout changed"
    write(PH, pv[:a] + seg + pv[b:])
    write(RH, r[:s] + r[e:])
    REPORT.append("[11A privacy] HTML: Data Privacy Policy moved from Refund to Privacy page")

# 11B. page titles said "Sokrio" twice ("Pricing Plans | Sokrio | Sokrio")
subs(public_files((".html", ".txt")), [
    (r"\| Sokrio \| Sokrio(?=[<\"\\])", "| Sokrio"),
    (r"\| Sokrio Careers \| Sokrio(?=[<\"\\])", "| Sokrio Careers"),
    (r"(Features \| Sokrio SFA (?:&amp;|&|\\u0026) DMS Platform) \| Sokrio(?=[<\"\\])", r"\1"),
], "11B titles", regex=True)

# 11C. every job page was titled "Join Our Team": use the job's own title and summary
for jd in sorted(glob.glob(p("careers", "*", ""))):
    hp = os.path.join(jd, "index.html")
    if not os.path.exists(hp):
        continue
    m = re.search(r'<h1 id="career-job-heading">([^<]+)</h1><p>([^<]+)</p>', read(hp))
    if not m:
        continue
    job_h, sub_h = m.group(1), m.group(2)                  # already HTML-escaped
    job_t, sub_t = _html.unescape(job_h), _html.unescape(sub_h)
    job_j, sub_j = json.dumps(job_t)[1:-1], json.dumps(sub_t)[1:-1]
    old_desc = "Discover exciting career opportunities and build the future of enterprise distribution technology with Sokrio."
    subs([hp], [("<title>Join Our Team | Sokrio Careers</title>", f"<title>{job_h} | Sokrio Careers</title>"),
                ('content="Join Our Team | Sokrio Careers"', f'content="{job_h} | Sokrio Careers"'),
                (f'content="{old_desc}"', f'content="{sub_h}"')], "11C job titles")
    rp = os.path.join(jd, "__rsc.txt")
    if os.path.exists(rp):
        subs([rp], [('"Join Our Team | Sokrio Careers"', f'"{job_j} | Sokrio Careers"'),
                    (f'"{old_desc}"', f'"{sub_j}"')], "11C job titles")
    # the same data is also inlined in the page (self.__next_f.push), with its quotes escaped
    esc = lambda s: json.dumps(s)[1:-1]
    subs([hp], [(esc('"Join Our Team | Sokrio Careers"'), esc(f'"{job_j} | Sokrio Careers"')),
                (esc(f'"{old_desc}"'), esc(f'"{sub_j}"'))], "11C job titles")

# 11D. Pricing page had no <h1>: its main heading becomes the h1, styled exactly as before
subs([PRICE_JS], [('(0,i.jsx)("h2",{id:"pricing-heading",', '(0,i.jsx)("h1",{id:"pricing-heading",')], "11D pricing h1")
subs([PRICE_HTML], [(r'<h2 id="pricing-heading">(.*?)</h2>', r'<h1 id="pricing-heading">\1</h1>')], "11D pricing h1", regex=True)
subs(glob.glob(p("_next", "static", "css", "*.css")), [(r"\.pricing-intro h2(?![\w-])", ".pricing-intro :is(h1,h2)")], "11D pricing h1", regex=True)

# 11E. homepage stats were older than Sokrio's Sep 2026 figures (2.28M+ outlets, 17.86M invoices)
subs([HOME_JS], [('value:"1M+",label:"Mapped Outlets"', 'value:"2M+",label:"Mapped Outlets"'),
                 ('value:"14M+",label:"Annual Invoices"', 'value:"17M+",label:"Annual Invoices"')], "11E stats")
subs([HOME_HTML], [('aria-label="1M+">1M+<', 'aria-label="2M+">2M+<'),
                   ('aria-label="14M+">14M+<', 'aria-label="17M+">17M+<')], "11E stats")

# 11G. app download tabs read "SR App" / "Manager App" as if they were two apps; it is one Sokrio App
subs([HOME_JS], [
    ('tabLabel:"SR App",title:"Download Sokrio SR App"', 'tabLabel:"Sales Reps",title:"Download Sokrio App for Sales Reps"'),
    ('tabLabel:"Manager App",title:"Download Sokrio Manager App"', 'tabLabel:"Managers",title:"Download Sokrio App for Managers"'),
    ('tabLabel:"Retail App"', 'tabLabel:"Retailers"'),
    ('mockupAlt:"Sokrio SR App home screen"', 'mockupAlt:"Sokrio App home screen for sales reps"'),
    ('mockupAlt:"Sokrio Manager Mobile App Screen"', 'mockupAlt:"Sokrio App screen for managers"'),
], "11G app tabs")
subs([HOME_HTML], [
    (">SR App</button>", ">Sales Reps</button>"), (">Manager App</button>", ">Managers</button>"),
    (">Retail App</button>", ">Retailers</button>"),
    ("<!-- -->Sokrio SR App</h2>", "<!-- -->Sokrio App for Sales Reps</h2>"),
    ('alt="Sokrio SR App home screen"', 'alt="Sokrio App home screen for sales reps"'),
], "11G app tabs")

# 11H-M. copy errors
PUB = public_files()
subs(PUB, [("the team Performance culture", "the team performance culture")], "11H copy")
subs(PUB, [("Sales Representatives face challenges collecting accurate orders from retailers, and how a new solution can help reduce faulty order collection, save time and money, and improve sales opportunities.",
            "Sales Representatives often struggle to collect accurate orders from retailers. Sokrio helps them reduce faulty order collection, save time and money, and find more sales opportunities."),
           ("Reduce faulty orders collection", "Reduce faulty order collection")], "11I copy")
subs(PUB, [("30% Increases of Shop Visit Time", "30% Increase in Shop Visit Time"),
           ("</span> Increases of Shop Visit Time", "</span> Increase in Shop Visit Time"),
           ("Improve customer engagement and increase sales With Sokrio", "Improve customer engagement and increase sales with Sokrio")], "11J copy")
subs(PUB, [("manual and automated discounting", "Manual and automated discounting"),
           ("promotion wise product filtering", "Promotion-wise product filtering"),
           ('"product visibility management"', '"Product visibility management"'),
           (">product visibility management<", ">Product visibility management<"),
           ("Delivery based sales Target monitoring", "Delivery-based sales target monitoring")], "11K copy")
subs(PUB, [("strong grab on MS Word", "strong command of MS Word"),
           ("Lunch Facilities: Full Subsidize", "Lunch: Fully subsidised")], "11L copy")
subs(PUB, [("will revert back to you soon", "will get back to you soon")], "11M copy")

# 11N. blog article linked to https://sokrio.com/contact in a new tab: on another domain that leaves the site
subs(glob.glob(p("api", "v1", "posts", "**", "*.json"), recursive=True), [
    ('<a target=\\"_blank\\" rel=\\"noopener noreferrer nofollow\\" href=\\"https://sokrio.com/contact\\"><strong>https://sokrio.com/contact</strong></a>',
     '<a href=\\"/contact\\"><strong>Contact Sokrio</strong></a>')], "11N blog link")

# safety: every script this file touched must still parse
import shutil as _sh, subprocess as _sp
if _sh.which("node"):
    for f in sorted(set(glob.glob(p("_next", "static", "chunks", "**", "*.js"), recursive=True))):
        if os.path.getmtime(f) > os.path.getmtime(os.path.join(SITE, "..", "mirror-log.json")):
            r = _sp.run(["node", "--check", f], capture_output=True, text=True)
            if r.returncode:
                sys.exit(f"SYNTAX ERROR after fixes in {os.path.relpath(f, SITE)}:\n{r.stderr[:500]}")

print("\n".join(REPORT) if REPORT else "All fixes were already applied.")
