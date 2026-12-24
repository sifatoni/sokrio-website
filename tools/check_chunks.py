"""Every script and style a page asks for must exist, also when Next.js cut its name in two
("45-abc" + end of one push + start of the next + "-s1.js"). Run after renaming a file in site/_next.
  python tools/check_chunks.py                    lists missing files
  python tools/check_chunks.py --rename OLD NEW   also changes OLD to NEW (same length) where it was cut in two"""
import os, re, sys
CUT = '"])</script><script>self.__next_f.push([1,"'
root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "site")
old = new = None
if sys.argv[1:2] == ["--rename"]:
    old, new = sys.argv[2:4]
    assert len(old) == len(new), "same length needed"
bad = 0
for r, _, fs in os.walk(root):
    for x in fs:
        if not x.endswith((".html", ".txt")): continue
        p = os.path.join(r, x)
        s = t = open(p, encoding="utf-8", newline="", errors="surrogateescape").read()
        if old:
            for i in range(1, len(old)): t = t.replace(old[:i] + CUT + old[i:], new[:i] + CUT + new[i:])
            if t != s: open(p, "w", encoding="utf-8", newline="", errors="surrogateescape").write(t); print("changed", p)
        base = "admin/_next/" if os.sep + "admin" in p[len(root):] else "_next/"
        for f in set(re.findall(r"static/(?:chunks|css)/[^\"\\?<>\s]+\.(?:js|css)", t.replace(CUT, ""))):
            if not os.path.exists(os.path.join(root, base, f.replace("%5B", "[").replace("%5D", "]"))):
                bad += 1; print("missing", os.path.relpath(p, root), f)
print("missing files:", bad)
