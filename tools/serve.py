"""Preview the copy locally, exactly as a configured static host serves it.

Run:   python -I serve.py          -> http://localhost:8080
       python -I serve.py 9000     -> another port
Clean URLs like sokrio.com: /blogs serves /blogs/index.html (no redirect, no trailing slash),
unknown paths get 404.html with status 404. Only the Python standard library is used.
"""
import http.server
import mimetypes
import os
import sys
import webbrowser
from urllib.parse import urlparse, unquote

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site"))
PORT = int(next((a for a in sys.argv[1:] if a.isdigit()), 8080))
for ext, ct in ((".webp", "image/webp"), (".avif", "image/avif"), (".woff2", "font/woff2"), (".woff", "font/woff"),
                (".svg", "image/svg+xml"), (".js", "application/javascript"), (".json", "application/json"),
                (".webmanifest", "application/manifest+json"), (".txt", "text/plain")):
    mimetypes.add_type(ct, ext)


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def resolve(self):
        path = unquote(urlparse(self.path).path)
        parts = [p for p in path.split("/") if p and p not in (".", "..")]
        fp = os.path.join(ROOT, *parts)
        if os.path.isfile(fp):
            return fp, 200
        if os.path.isfile(os.path.join(fp, "index.html")):
            return os.path.join(fp, "index.html"), 200
        return os.path.join(ROOT, "404.html"), 404

    def send_file(self, head_only):
        if urlparse(self.path).path.endswith("/") and urlparse(self.path).path != "/":
            self.send_response(301); self.send_header("Location", urlparse(self.path).path.rstrip("/")); self.end_headers(); return
        fp, code = self.resolve()
        data = open(fp, "rb").read()
        self.send_response(code)
        self.send_header("Content-Type", mimetypes.guess_type(fp)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if not head_only:
            self.wfile.write(data)

    def do_GET(self): self.send_file(False)
    def do_HEAD(self): self.send_file(True)
    def log_message(self, *a): pass


if __name__ == "__main__":
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H)
    url = f"http://localhost:{PORT}"
    print("Sokrio copy running at", url, "- press Ctrl+C to stop")
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
