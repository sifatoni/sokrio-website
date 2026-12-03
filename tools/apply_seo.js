// Put the SEO settings (cms/seo.json) on every page of site/, and rewrite site/sitemap.xml and site/robots.txt.
// The admin does this by itself on every SEO / blog / job / case-study save. Run it on a computer after rebuilding pages
// with the Python tools (they write the pages without these tags):
//   node tools/apply_seo.js           -> changes the files
//   node tools/apply_seo.js --check   -> only lists what would change
"use strict";
const path = require("path");
const fs = require("fs");
const SEO = require("../site/api/_cms/seo");

const root = path.join(__dirname, "..");
const readBuf = async (p) => { try { return fs.readFileSync(path.join(root, p)); } catch (e) { return null; } };

(async () => {
  const check = process.argv.includes("--check");
  const s = await SEO.loadSettings(readBuf);
  const items = await SEO.loadItems(readBuf);
  const r = await SEO.build(readBuf, s, items, {});
  const files = [{ path: "cms/seo.json", content: JSON.stringify(s, null, 1) }, ...r.files];
  for (const f of files) {
    const fp = path.join(root, f.path);
    console.log((f.content == null ? "remove " : "write  ") + f.path);
    if (check) continue;
    if (f.content == null) { try { fs.unlinkSync(fp); } catch (e) { /* gone */ } continue; }
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, f.content);
  }
  r.warn.forEach((w) => console.log("could not change (kept as is): " + w));
  console.log(files.length + " file(s)" + (check ? " would change" : " written") + "; " + items.posts.length + " posts, " + items.jobs.length + " jobs, " + items.cases.length + " case studies");
})().catch((e) => { console.error(e); process.exit(1); });
