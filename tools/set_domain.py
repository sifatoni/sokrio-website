"""Point the copy's own address at a new domain (canonical links, social-share tags, sitemap, robots.txt).

Usage:  python -I set_domain.py https://www.newdomain.com
        python -I set_domain.py https://sokrio.com        (switch back)
Scripts (/_next) are not touched: the helper portable.js already handles their sokrio.com calls.
"""
import os
import re
import sys

SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site"))
STATE = os.path.join(SITE, ".domain")

if len(sys.argv) != 2 or not re.match(r"^https?://[A-Za-z0-9.-]+(:\d+)?$", sys.argv[1].rstrip("/")):
    sys.exit("Usage: python -I set_domain.py https://www.newdomain.com")
new = sys.argv[1].rstrip("/")
old = open(STATE).read().strip() if os.path.exists(STATE) else "https://sokrio.com"
if new == old:
    sys.exit("Already set to " + new)

n = 0
for dp, _, fs in os.walk(SITE):
    if os.sep + "_next" in dp:
        continue
    for f in fs:
        if f.endswith((".html", ".txt", ".xml")) or f == "robots.txt":
            fp = os.path.join(dp, f)
            t = open(fp, encoding="utf-8", errors="replace").read()
            nt = t.replace(old + "/", new + "/").replace('"' + old + '"', '"' + new + '"').replace(">" + old + "<", ">" + new + "<").replace(" " + old + "\n", " " + new + "\n")
            if nt != t:
                open(fp, "w", encoding="utf-8", newline="").write(nt); n += 1
open(STATE, "w").write(new)
print(f"{old} -> {new} in {n} files")
