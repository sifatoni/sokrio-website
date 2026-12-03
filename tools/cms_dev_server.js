/*
 * Try the admin on this computer (no GitHub, no Vercel): serves site/ and runs api/cms.js, saving into a folder.
 *
 *   set CMS_FOLDER=C:\path\to\a\copy\of\this\repo      (the admin writes here: use a copy, not your real files)
 *   set ADMIN_EMAIL=you@example.com
 *   set ADMIN_PASSWORD=something
 *   node tools/cms_dev_server.js 8790
 * then open http://sokrio.localhost:8790/admin/login
 * (use "sokrio.localhost", not "localhost": the admin screens treat plain localhost as a developer machine)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = process.env.CMS_FOLDER ? path.join(process.env.CMS_FOLDER, "site") : path.join(__dirname, "..", "site");
const handler = require(path.join(__dirname, "..", "site", "api", "cms.js"));
const PORT = Number(process.argv[2]) || 8790;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2", ".pdf": "application/pdf", ".avif": "image/avif" };
const REWRITES = [[/^\/blogs\/[^/]+$/, "/blogs/what-is-a-distribution-management-system-dms"], [/^\/careers\/[^/]+$/, "/careers/devops"], [/^\/results\/[^/]+$/, "/results/sales-increase"]];

function file(p) {
  const fp = path.join(ROOT, decodeURIComponent(p));
  if (!fp.startsWith(ROOT)) return null;
  for (const c of [fp, fp + ".html", path.join(fp, "index.html")]) { try { if (fs.statSync(c).isFile()) return c; } catch (e) { /* next */ } }
  return null;
}

http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname.startsWith("/api/cms")) return handler(req, res);
  let f = file(u.pathname);
  if (!f) for (const [re, to] of REWRITES) if (re.test(u.pathname)) { f = file(to); break; }
  if (!f) { res.statusCode = 404; f = path.join(ROOT, "404.html"); }
  res.setHeader("Content-Type", TYPES[path.extname(f)] || "application/octet-stream");
  res.setHeader("Cache-Control", "no-store");
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log("admin test server: http://sokrio.localhost:" + PORT + "/admin/login  (saving into " + (process.env.CMS_FOLDER || "?") + ")"));
