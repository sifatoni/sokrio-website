"""Makes ../sokrio-site-upload.zip: the contents of site/ (including .htaccess), ready to upload
to any host's web root (cPanel File Manager -> public_html -> Upload -> Extract).
Usage: python -I make_zip.py
"""
import os
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", "site"))
OUT = os.path.abspath(os.path.join(HERE, "..", "sokrio-site-upload.zip"))
n = 0
with zipfile.ZipFile(OUT + ".part", "w", zipfile.ZIP_DEFLATED) as z:
    for dp, _, fs in os.walk(SITE):
        for f in fs:
            if f.endswith(".part") or f == ".domain":
                continue
            fp = os.path.join(dp, f)
            z.write(fp, os.path.relpath(fp, SITE).replace("\\", "/")); n += 1
os.replace(OUT + ".part", OUT)
print(n, "files ->", OUT, round(os.path.getsize(OUT) / 1048576, 1), "MB")
