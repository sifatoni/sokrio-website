"""Finds every file the saved pages, data (JSON), navigation payloads and scripts point to,
and downloads any that are missing. Also makes absolute https://sokrio.com/<file> links inside the
saved data relative, so the copy never depends on sokrio.com being online.
Run after mirror.py and pass2.py:  python -I fill_missing.py
"""
import importlib.util
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("mirror", os.path.join(HERE, "mirror.py"))
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)
SITE = M.SITE

EXT = r"(?:png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|pdf|woff2?|ttf|css|js)"
REF = re.compile(r'(?:https?:)?(?://(?:www\.)?sokrio\.com)?(/(?!/)[A-Za-z0-9_\-./%()@~+]+?\.' + EXT + r')(?=[\\"\'\s)?#,]|$)')
ABS = re.compile(r'https?://(?:www\.)?sokrio\.com(/(?:images|uploads|media|_next|fonts|icons|assets|files)/)')


def main():
    wanted = set()
    changed = 0
    for dp, _, fs in os.walk(SITE):
        for f in fs:
            if not f.endswith((".json", ".html", ".txt", ".js", ".css")):
                continue
            fp = os.path.join(dp, f)
            t = open(fp, encoding="utf-8", errors="replace").read()
            if f.endswith((".json", ".txt")):
                nt = ABS.sub(r"\1", t)
                if nt != t:
                    M.save(fp, nt.encode("utf-8")); t = nt; changed += 1
            for m in REF.finditer(t):
                u = m.group(1).replace("\\/", "/")
                if u.startswith("/api/") or "/_next/image" in u or "//" in u:
                    continue
                wanted.add(u.split("?")[0])
    # lazy webpack chunks: runtime builds "static/chunks/"+id+".<hash>.js" for ids used as x.e(<id>)
    for app in ("", "/admin"):
        cdir = os.path.join(SITE, *[p for p in (app.strip("/"), "_next", "static", "chunks") if p])
        if not os.path.isdir(cdir):
            continue
        js = ""
        for dp, _, fs in os.walk(cdir):
            for f in fs:
                if f.endswith(".js"):
                    js += open(os.path.join(dp, f), encoding="utf-8", errors="replace").read()
        hashes = set(re.findall(r'"static/chunks/"\+\w\+"\.([0-9a-f]+)\.js"', js))
        ids = set(re.findall(r'[A-Za-z_$]\.e\((\d+)\)', js))
        for h in hashes:
            for i in ids:
                wanted.add(f"{app}/_next/static/chunks/{i}.{h}.js")
    missing = sorted(u for u in wanted if not os.path.isfile(M.local_path(u)) and not re.match(r"^/(chunks|css)/", u))
    print("referenced files:", len(wanted), "missing:", len(missing), "data files made relative:", changed)
    got = 0
    for u in missing:
        st, ct, data, _ = M.fetch(M.BASE + u)
        if st == 200 and "text/html" not in ct:
            M.save(M.local_path(u), data); got += 1; print("  +", u)
        else:
            print("  - not on sokrio.com either:", u, st)
    print("downloaded", got)


if __name__ == "__main__":
    main()
