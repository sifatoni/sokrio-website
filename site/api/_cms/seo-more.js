// More SEO tools for Admin -> SEO (the extra tabs added by assets/admin-seo-extra.js):
//   - Analytics & verification: Google Analytics 4 ID, Google Search Console and Bing Webmaster verification codes
//   - Redirects: old address -> new address (301), written for Vercel (vercel.json), Cloudflare / Netlify (_redirects),
//     Apache (.htaccess) and tools/redirects.txt (used by tools/fixes.py)
//   - FAQs and videos per page: shown on the page and added to Google's structured data (FAQPage, VideoObject)
//   - Glossary: the /glossary page, built from a list of terms (DefinedTermSet)
// Used by seo.js (building pages) and api/cms.js (saving).
"use strict";
const U = require("./util");

const fail = (status, message) => Object.assign(new Error(message), { status });
const str = (v) => (v == null ? "" : String(v)).replace(/\u0000/g, "").trim();
const esc = (s) => U.esc(String(s == null ? "" : s));
const slugify = (s) => str(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "term";

// ---------- analytics & verification
function cleanTracking(b, old) {
  const o = { ...old };
  if (b.ga4Id !== undefined) {
    const v = str(b.ga4Id).toUpperCase();
    if (v && !/^G-[A-Z0-9]{4,16}$/.test(v)) throw fail(400, "The Google Analytics ID looks wrong. It starts with G-, for example G-AB12CD34EF.");
    o.ga4Id = v;
  }
  for (const [k, label] of [["googleVerification", "Google Search Console"], ["bingVerification", "Bing Webmaster Tools"]]) {
    if (b[k] === undefined) continue;
    let v = str(b[k]);
    const m = /content\s*=\s*["']([^"']+)["']/i.exec(v);   // the whole <meta ...> tag was pasted
    if (m) v = m[1].trim();
    if (v && !/^[A-Za-z0-9_\-=.+]{6,120}$/.test(v)) throw fail(400, "The " + label + " code looks wrong. Paste only the code (or the whole <meta> tag) from " + label + ".");
    o[k] = v;
  }
  return o;
}

// counts presses on the contact buttons, phone numbers, email addresses and app links (only that it happened, nothing typed).
// The names are shown in Admin -> Analytics (EVENTS in analytics.js). Sent forms are counted in portable.js.
const CLICKS = '(function(){document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"",t=a.textContent||"",n="";' +
  'if(/^tel:/i.test(h))n="click_phone";else if(/^mailto:/i.test(h))n="click_email";else if(/^https:\\/\\/(play\\.google|apps\\.apple)\\.com/i.test(h))n="click_app";' +
  'else if(/^(https:\\/\\/sokrio\\.com)?\\/contact\\/?([?#].*)?$/i.test(h)||h==="#write-to-us")n=/trial/i.test(t)?"click_free_trial":/demo|assessment/i.test(t)?"click_demo":"click_contact";' +
  'if(n)gtag("event",n)},true)})();';

function trackingTags(g, isHome) {
  const out = [];
  if (isHome && g.googleVerification) out.push('<meta name="google-site-verification" content="' + esc(g.googleVerification) + '" data-seo="1">');
  // the Website Manager's own Google account (Admin -> Analytics -> Connect); Google checks this tag again from time to time
  if (isHome && g.googleVerificationCms) out.push('<meta name="google-site-verification" content="' + esc(g.googleVerificationCms) + '" data-seo="1">');
  if (isHome && g.bingVerification) out.push('<meta name="msvalidate.01" content="' + esc(g.bingVerification) + '" data-seo="1">');
  if (g.ga4Id) {
    out.push('<script async src="https://www.googletagmanager.com/gtag/js?id=' + esc(g.ga4Id) + '" data-seo="1"></script>');
    out.push('<script data-seo="1">if(!/(^|\\.)sokrio\\.com$/.test(location.hostname))window["ga-disable-' + g.ga4Id + '"]=true;window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","' + g.ga4Id + '");' + CLICKS + '</script>');
  }
  return out;
}

// ---------- redirects
const SEED_REDIRECTS = [
  // old blog posts (Dec 2026 blog relaunch). Change "/blogs" to the new article once it is published.
  ["/blogs/the-blueprint-step-by-step-guide-to-automating-field-sales-operations", "/blogs/what-is-a-distribution-management-system-dms", "Old post"],
  ["/blogs/sokrios-5-step-retail-automation-blueprint", "/blogs/what-is-a-distribution-management-system-dms", "Old post"],
  ["/blogs/how-dms-automates-tracking-and-monitoring-in-fmcg", "/blogs/what-is-a-distribution-management-system-dms", "Old post"],
  ["/blogs/sokrio-smarter-tools-for-smarter-distribution", "/blogs/what-is-a-distribution-management-system-dms", "Old post"],
  ["/blogs/boost-fmcg-sales-with-sokrios-advanced-analytics", "/blogs/what-is-a-distribution-management-system-dms", "Old post"],
  ["/blogs/smarter-sales-with-sokrios-market-basket-analysis", "/blogs", "Old post: point to article 2 (SFA vs CRM) when published"],
  ["/blogs/how-to-manage-a-sales-team-in-2026", "/blogs", "Old post: point to article 2 (SFA vs CRM) when published"],
  ["/blogs/equipping-field-sales-team-with-smarter-digital-tools-2026", "/blogs", "Old post: point to article 2 (SFA vs CRM) when published"],
  ["/blogs/live-location-vs-periodic-check-ins-what-field-sales-really-need", "/blogs", "Old post: point to article 2 (SFA vs CRM) when published"],
  ["/blogs/why-real-time-field-force-tracking-is-revolutionizing-distribution-management", "/blogs", "Old post: point to article 2 (SFA vs CRM) when published"],
  ["/blogs/complete-blueprint-scaling-fmcg-distribution-networks-emerging-markets", "/blogs", "Old post: point to article 3 (Route-to-Market) when published"],
  ["/blogs/mastering-fmcg-route-optimization-how-smart-dispatch-cuts-fuel-time", "/blogs", "Old post: point to article 3 (Route-to-Market) when published"],
  ["/blogs/10-essential-field-sales-kpis-every-commercial-director-must-track-daily", "/blogs", "Old post: point to article 5 (Distributor metrics) when published"],
  ["/blogs/how-internal-kpi-and-sales-predictor-analysis-fuel-smarter-sales-decisions", "/blogs", "Old post: point to article 5 (Distributor metrics) when published"],
  ["/blogs/sokrios-innovation-recognized-at-the-l3ad-net-digital-startup-awards", "/blogs", "Old company news"],
  ["/blogs/sokrio-wins-prestigious-digital-startup-award-bangladesh-innovation-conclave", "/blogs", "Old company news"]
].map(([from, to, note]) => ({ from, to, note }));

const BLOCKED = /^\/(admin|api|apidata|_next|assets|images|uploads|public)(\/|$)/;
function normFrom(v, domain) {
  let s = str(v);
  if (/^https?:\/\//i.test(s)) {
    let x; try { x = new URL(s); } catch (e) { return null; }
    if (!/(^|\.)sokrio\.com$/i.test(x.hostname) && x.origin !== domain) return null;
    s = x.pathname;
  }
  s = s.split(/[?#]/)[0];
  if (!s.startsWith("/")) s = "/" + s;
  s = s.replace(/\/{2,}/g, "/");
  if (s.length > 1) s = s.replace(/\/+$/, "");
  return s;
}
function normTo(v, domain) {
  const s = str(v);
  if (/^https?:\/\//i.test(s)) {
    let x; try { x = new URL(s); } catch (e) { return null; }
    if (/(^|\.)sokrio\.com$/i.test(x.hostname) && !/^(www\.)?sokrio\.com$/i.test(x.hostname)) return x.href;   // a subdomain
    if (/^(www\.)?sokrio\.com$/i.test(x.hostname)) return (x.pathname.length > 1 ? x.pathname.replace(/\/+$/, "") : "/") + x.search + x.hash;
    return x.href;
  }
  if (!s) return null;
  let p = s.startsWith("/") ? s : "/" + s;
  const tail = (p.match(/[?#].*$/) || [""])[0];
  p = p.slice(0, p.length - tail.length).replace(/\/{2,}/g, "/");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return /^\/[A-Za-z0-9\/_.~%-]*$/.test(p) ? p + tail : null;
}

/** livePaths: addresses that are real pages now (main pages, published posts...). A redirect may not take one over. */
function cleanRedirects(list, livePaths, domain) {
  if (!Array.isArray(list)) throw fail(400, "Redirects must be a list.");
  if (list.length > 500) throw fail(400, "At most 500 redirects.");
  const out = [], seen = new Map();
  list.forEach((r, i) => {
    const n = i + 1;
    if (!r || (!str(r.from) && !str(r.to))) return;   // an empty row
    const from = normFrom(r.from, domain), to = normTo(r.to, domain);
    if (!from || !/^\/[A-Za-z0-9\/_.~%-]+$/.test(from) || from === "/") throw fail(400, "Row " + n + ": the old address must be a path on sokrio.com, like /blogs/old-post.");
    if (BLOCKED.test(from)) throw fail(400, "Row " + n + ": " + from + " cannot be redirected (it is used by the website itself).");
    if (!to) throw fail(400, "Row " + n + ": the new address must be a path like /blogs/new-post or a full https:// link.");
    if (from === to.split(/[?#]/)[0]) throw fail(400, "Row " + n + ": the old and new address are the same.");
    if (livePaths.has(from)) throw fail(400, "Row " + n + ": " + from + " is a live page. Unpublish or delete it first, or remove this redirect.");
    if (seen.has(from)) throw fail(400, "Row " + n + ": " + from + " is already redirected in row " + seen.get(from) + ".");
    seen.set(from, n);
    out.push({ from, to, note: str(r.note).slice(0, 200) });
  });
  // no chains: old -> older -> new becomes old -> new
  const map = new Map(out.map((r) => [r.from, r.to]));
  for (const r of out) {
    let t = r.to, hops = 0;
    while (map.has(t.split(/[?#]/)[0]) && hops < 20) { t = map.get(t.split(/[?#]/)[0]); hops++; }
    if (hops >= 20 || t.split(/[?#]/)[0] === r.from) throw fail(400, r.from + " redirects in a loop. Check the new addresses.");
    r.to = t;
  }
  return out;
}

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
async function redirectFiles(readBuf, list, pagePaths) {
  const files = [];
  const txt = async (p) => { const b = await readBuf(p); return b ? b.toString("utf8") : null; };
  // Vercel
  const vj = await txt("site/vercel.json");
  if (vj) {
    const v = JSON.parse(vj);
    v.redirects = list.map((r) => ({ source: r.from, destination: r.to, permanent: true }));
    const out = JSON.stringify(v, null, 2) + "\n";
    if (out !== vj) files.push({ path: "site/vercel.json", content: out });
  }
  // Cloudflare Pages / Workers static assets, Netlify
  const rd = await txt("site/_redirects");
  if (rd != null) {
    const START = "# redirects from Admin -> SEO -> Redirects (start)", END = "# redirects from Admin -> SEO -> Redirects (end)";
    let lines = rd.replace(/\r\n/g, "\n").split("\n");
    const a = lines.indexOf(START), b = lines.indexOf(END);
    if (a >= 0 && b > a) lines.splice(a, b - a + 1);
    // older redirect lines (written by make_redirects.py from tools/redirects.txt); the "/x/ -> /x" lines stay
    lines = lines.filter((l) => !/^\S+\s+\S+\s+301\s*$/.test(l) || l.split(/\s+/)[0].endsWith("/"));
    const block = [START, ...list.flatMap((r) => [r.from + "  " + r.to + "  301", r.from + "/  " + r.to + "  301"]), END];
    const at = lines[0] && lines[0].startsWith("#") ? 1 : 0;
    lines.splice(at, 0, ...block);
    // pages added after make_redirects.py last ran (e.g. /glossary): clean address -> its index.html
    const catchAll = lines.findIndex((l) => /^\/\*\s/.test(l));
    const add = [];
    for (const p of pagePaths || []) {
      if (p === "/" || lines.some((l) => l.split(/\s+/)[0] === p)) continue;
      add.push(p + "/  " + p + "  301", p + "  " + p + "/index.html  200");
    }
    if (add.length) lines.splice(catchAll >= 0 ? catchAll : lines.length, 0, ...add);
    const out = lines.join("\n").replace(/\n*$/, "\n");
    if (out !== rd) files.push({ path: "site/_redirects", content: out });
  }
  // Apache (cPanel)
  const ht = await txt("site/.htaccess");
  if (ht != null) {
    const block = "# blog redirects (tools/redirects.txt)\n" + list.map((r) => "RedirectMatch 301 ^" + reEsc(r.from) + "/?$ " + r.to + "\n").join("");
    const out = ht.replace(/# blog redirects \(tools\/redirects\.txt\)\n((?:Redirect|RedirectMatch) 301 [^\n]*\n)*/, "").replace(/\n+$/, "") + "\n\n" + block;
    if (out !== ht) files.push({ path: "site/.htaccess", content: out });
  }
  // the list the Python tools read
  const rt = await txt("tools/redirects.txt");
  const out = "# Permanent (301) redirects for the copy:  <old path>  <new path>\n# Kept in step with Admin -> SEO -> Redirects (cms/seo.json). Used by fixes.py and make_redirects.py.\n" +
    list.map((r) => r.from + "  " + r.to + "\n").join("");
  if (out !== rt) files.push({ path: "tools/redirects.txt", content: out });
  return files;
}

// ---------- FAQs and videos per page
function youtubeId(u) {
  const s = str(u);
  const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(s) || /^([A-Za-z0-9_-]{11})$/.exec(s);
  return m ? m[1] : null;
}
function cleanExtras(b) {
  const faqs = (Array.isArray(b.faqs) ? b.faqs : []).filter((f) => f && (str(f.q) || str(f.a)));
  if (faqs.length > 30) throw fail(400, "At most 30 questions per page.");
  const outF = faqs.map((f, i) => {
    const q = str(f.q), a = str(f.a).replace(/\r\n/g, "\n");
    if (!q || !a) throw fail(400, "Question " + (i + 1) + ": fill in both the question and the answer.");
    if (q.length > 300 || a.length > 2000) throw fail(400, "Question " + (i + 1) + " is too long (question 300, answer 2,000 characters at most).");
    return { q, a };
  });
  const vids = (Array.isArray(b.videos) ? b.videos : []).filter((v) => v && (str(v.url) || str(v.title)));
  if (vids.length > 10) throw fail(400, "At most 10 videos per page.");
  const outV = vids.map((v, i) => {
    const id = youtubeId(v.url);
    if (!id) throw fail(400, "Video " + (i + 1) + ": paste a YouTube link, like https://www.youtube.com/watch?v=...");
    const title = str(v.title);
    if (!title) throw fail(400, "Video " + (i + 1) + ": give the video a title.");
    const date = str(v.uploadDate) || new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw fail(400, "Video " + (i + 1) + ": the upload date must look like 2026-12-06.");
    return { url: "https://www.youtube.com/watch?v=" + id, id, title: title.slice(0, 120), description: str(v.description).slice(0, 500), uploadDate: date };
  });
  return { faqTitle: str(b.faqTitle).slice(0, 120), videoTitle: str(b.videoTitle).slice(0, 120), faqs: outF, videos: outV };
}
const hasExtras = (p) => !!(p && ((p.faqs && p.faqs.length) || (p.videos && p.videos.length)));

const CSS = '<style>' +
  '.sx{padding:72px 0;color:inherit}.sx .sx-in{max-width:1100px;margin:0 auto;padding:0 24px}' +
  '.sx h2{font-size:clamp(26px,3vw,36px);line-height:1.2;margin:0 0 24px;font-weight:700;color:inherit}' +
  '.sx-faq details{border-bottom:1px solid var(--line,rgba(128,128,128,.28))}' +
  '.sx-faq summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:20px;padding:18px 4px;font-weight:600;font-size:17px}' +
  '.sx-faq summary::-webkit-details-marker{display:none}' +
  '.sx-faq summary:after{content:"+";flex:none;width:26px;height:26px;border-radius:50%;border:1px solid var(--line-2,rgba(128,128,128,.4));display:grid;place-items:center;transition:transform .3s}' +
  '.sx-faq details[open] summary:after{transform:rotate(45deg)}' +
  '.sx-faq details p{margin:0;padding:0 4px 18px;opacity:.85;line-height:1.6;max-width:70ch;white-space:pre-line}' +
  '.sx-vids{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px}' +
  '.sx-vid{display:block;color:inherit;text-decoration:none}' +
  '.sx-vid .sx-play{position:relative;display:block;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000}' +
  '.sx-vid img,.sx-vid iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}' +
  '.sx-vid .sx-play:after{content:"";position:absolute;left:50%;top:50%;width:68px;height:48px;margin:-24px 0 0 -34px;border-radius:12px;background:rgba(255,0,0,.9) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath fill=%27%23fff%27 d=%27M8 5v14l11-7z%27/%3E%3C/svg%3E") center/26px no-repeat}' +
  '.sx-vid.on .sx-play:after{display:none}' +
  '.sx-vid b{display:block;margin:12px 0 4px;font-size:17px}.sx-vid span.d{display:block;opacity:.8;font-size:15px;line-height:1.5}' +
  '@media(max-width:640px){.sx{padding:48px 0}.sx-vids{grid-template-columns:1fr}}' +
  '</style>';

/** the visible FAQ / video section of one page (same markup on every kind of page) */
function extrasHtml(p) {
  if (!hasExtras(p)) return "";
  let h = '<div class="sx-wrap" data-sx="1">' + CSS;
  if (p.videos && p.videos.length) {
    h += '<section class="sx sx-video-sec"><div class="sx-in"><h2>' + esc(p.videoTitle || "Watch Sokrio in action") + '</h2><div class="sx-vids">' +
      p.videos.map((v) => '<a class="sx-vid" href="' + esc(v.url) + '" data-yt="' + esc(v.id) + '" target="_blank" rel="noopener"><span class="sx-play"><img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt="' + esc(v.title) + '" loading="lazy" width="480" height="360"></span><b>' + esc(v.title) + "</b>" + (v.description ? '<span class="d">' + esc(v.description) + "</span>" : "") + "</a>").join("") +
      "</div></div></section>";
  }
  if (p.faqs && p.faqs.length) {
    h += '<section class="sx sx-faq"><div class="sx-in"><h2>' + esc(p.faqTitle || "Frequently asked questions") + "</h2>" +
      p.faqs.map((f) => "<details><summary>" + esc(f.q) + "</summary><p>" + esc(f.a) + "</p></details>").join("") + "</div></section>";
  }
  return h + "</div>";
}

// FAQs already written into a page (the new design pages: <details><summary>Q<i></i></summary><p>A</p></details>)
function pageFaqs(html) {
  const body = html.replace(/<!--seo-extras-->[\s\S]*?<!--\/seo-extras-->/g, "");
  const out = [], re = /<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>\s*<\/details>/g;
  let m;
  while ((m = re.exec(body))) {
    const q = textOf(m[1]), a = textOf(m[2]);
    if (q && a) out.push({ q, a });
  }
  return out;
}
function textOf(h) {
  return String(h).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—").replace(/&rarr;/g, "→").replace(/&middot;/g, "·")
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function faqLd(faqs, url) {
  return { "@type": "FAQPage", "@id": url + "#faq", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
}
function videoLd(v) {
  return { "@type": "VideoObject", name: v.title, description: v.description || v.title, thumbnailUrl: ["https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg"],
    uploadDate: v.uploadDate, embedUrl: "https://www.youtube.com/embed/" + v.id, url: v.url };
}

/** put the section into a plain (non-Next.js) page, just before </main> (or before the footer) */
function placeExtras(html, sectionHtml) {
  let h = html.replace(/<!--seo-extras-->[\s\S]*?<!--\/seo-extras-->\n?/g, "");
  if (!sectionHtml) return h;
  const block = "<!--seo-extras-->" + sectionHtml + "<!--/seo-extras-->\n";
  const i = h.lastIndexOf("</main>");
  const j = i >= 0 ? i : h.search(/<footer[\s>]/);
  if (j < 0) return h;
  return h.slice(0, j) + block + h.slice(j);
}

// ---------- glossary
const SEED_GLOSSARY = [
  ["Distribution Management System (DMS)", "Software that connects a manufacturer with its distributors, field sales team and retail shops. It records orders, deliveries, stock, payments and shop visits in one place, so head office can see secondary sales as they happen."],
  ["Sales Force Automation (SFA)", "Mobile and web tools that support a field sales team: visit plans, order taking, attendance, targets and reports. In Sokrio, SFA is part of Sokrio DMS."],
  ["Primary sales", "Sales from the company (manufacturer) to its distributors. These usually appear in the company's ERP as distributor invoices."],
  ["Secondary sales", "Sales from distributors to retail shops (outlets). They show what is really moving in the market, but are often invisible to head office without a DMS."],
  ["Tertiary sales", "Sales from the retail shop to the end consumer."],
  ["Distributor (DB)", "A business that buys stock from the company and sells and delivers it to retail shops in its area. Also called a distributor house or DB point."],
  ["Outlet", "A retail shop that buys from a distributor, such as a neighbourhood grocery (mudi dokan), pharmacy or hardware shop."],
  ["Sales Representative (SR)", "A field salesperson who visits outlets on a set route, takes orders and collects information from the market."],
  ["Delivery Sales Representative (DSR)", "A field salesperson who sells and delivers at the same visit, or delivers the orders an SR has taken."],
  ["Route (beat)", "The fixed set of outlets an SR or van visits on a given day. A beat plan decides which route is covered on which day."],
  ["Route plan", "The schedule that tells each SR which route to cover and in what order, so every outlet is visited at the right frequency."],
  ["Territory", "An area of the market (for example a zone, region or district) that a manager and team are responsible for."],
  ["Memo", "A sales order taken at an outlet. Memo count is the number of outlets that placed an order."],
  ["Productive call", "A shop visit that ends with at least one order."],
  ["Strike rate", "The share of visits that become productive calls: productive calls ÷ total visits."],
  ["Lines Per Call (LPC)", "The average number of different products (lines) ordered per memo. A higher LPC means a wider range is selling in each shop."],
  ["Effective Coverage of Outlets (ECO)", "The number or share of outlets that bought at least once in a period, out of all outlets on the routes."],
  ["Bounce rate (outlets)", "The share of outlets that were visited but did not order."],
  ["Geo-fencing", "Using the phone's GPS to confirm that an SR is physically at the outlet before a visit or order can be recorded."],
  ["Day In / Day Out", "The start and end of a field worker's working day, recorded in the app as attendance (often with a selfie and location)."],
  ["Joint call", "A visit where a manager or supervisor accompanies an SR in the market to coach and check the work."],
  ["Trade Price (TP)", "The price at which a retailer buys a product from the distributor."],
  ["Maximum Retail Price (MRP)", "The highest price at which the product may be sold to the consumer."],
  ["Distributor Price (DP)", "The price at which the distributor buys from the company."],
  ["Carton (CTN)", "A case of products packed together. Orders are often counted in cartons and pieces (PCS)."],
  ["Trade promotion", "An offer to retailers or distributors, such as a discount, free product or slab offer, to push sales of a product."],
  ["Quantity Purchase Scheme (QPS)", "A scheme that rewards an outlet or distributor for buying above set quantity slabs over a period."],
  ["Stock-out", "When a product is not available at the distributor or in the shop, so a sale is lost."],
  ["Order to cash", "The full cycle from taking an order to delivering it and collecting the payment."],
  ["Route to market (RTM)", "How a company's products reach shops and consumers: the mix of distributors, routes, vans and channels it uses."],
  ["Silent bleed", "When a regular outlet slowly orders less or orders less often, without anyone noticing, until the account is lost. Sokrio Executive Intelligence flags it early."]
].map(([term, definition]) => ({ term, definition })).sort((a, c) => a.term.localeCompare(c.term, "en", { sensitivity: "base" }));

function cleanGlossary(b) {
  const list = (Array.isArray(b.terms) ? b.terms : []).filter((t) => t && (str(t.term) || str(t.definition)));
  if (list.length > 300) throw fail(400, "At most 300 terms.");
  const seen = new Set();
  const terms = list.map((t, i) => {
    const term = str(t.term), definition = str(t.definition).replace(/\r\n/g, "\n");
    if (!term || !definition) throw fail(400, "Term " + (i + 1) + ": fill in both the term and its meaning.");
    if (term.length > 100 || definition.length > 1500) throw fail(400, "Term " + (i + 1) + " is too long (term 100, meaning 1,500 characters at most).");
    if (seen.has(term.toLowerCase())) throw fail(400, '"' + term + '" is in the list twice.');
    seen.add(term.toLowerCase());
    return { term, definition };
  }).sort((a, c) => a.term.localeCompare(c.term, "en", { sensitivity: "base" }));
  return { title: str(b.title).slice(0, 120), intro: str(b.intro).slice(0, 600), terms };
}

const sortTerms = (list) => list.slice().sort((a, c) => a.term.localeCompare(c.term, "en", { sensitivity: "base" }));
function termId(t, used) {
  let id = "term-" + slugify(t), n = 2;
  while (used.has(id)) id = "term-" + slugify(t) + "-" + n++;
  used.add(id);
  return id;
}

/** the /glossary page: the header, footer and styles of a new design page (tpl) around the list of terms */
function glossaryHtml(tpl, gl) {
  const a = tpl.indexOf("<main>"), b = tpl.lastIndexOf("</main>");
  if (a < 0 || b < a) return null;
  const used = new Set(), groups = new Map();
  for (const t of sortTerms(gl.terms)) {
    const L = /^[a-z]/i.test(t.term) ? t.term[0].toUpperCase() : "#";
    if (!groups.has(L)) groups.set(L, []);
    groups.get(L).push({ ...t, id: termId(t.term, used) });
  }
  const css = "<style>" +
    ".sx-gl{padding:140px 0 90px}.sx-gl .section-head{max-width:820px}" +
    ".sx-az{display:flex;flex-wrap:wrap;gap:8px;margin:28px 0 8px}.sx-az a{min-width:38px;height:38px;padding:0 10px;display:grid;place-items:center;border-radius:10px;border:1px solid var(--line,rgba(128,128,128,.3));color:inherit;text-decoration:none;font-weight:600}" +
    ".sx-az a:hover{border-color:var(--ei,#3fd6cb)}" +
    ".sx-gl h2{font-size:30px;margin:48px 0 8px;scroll-margin-top:100px}" +
    ".sx-gl dl{margin:0}.sx-gl .sx-t{padding:18px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));scroll-margin-top:100px}" +
    ".sx-gl dt{font-weight:700;font-size:18px;margin:0 0 6px}.sx-gl dd{margin:0;color:var(--text-2,inherit);line-height:1.65;max-width:75ch;white-space:pre-line}" +
    ".sx-gl .sx-t:target{background:rgba(63,214,203,.08)}" +
    "@media(max-width:640px){.sx-gl{padding:110px 0 60px}}" +
    "</style>";
  const L = [...groups.keys()];
  const body = '<main>\n' + css + '<section class="section sx-gl"><div class="wrap">' +
    '<div class="section-head"><span class="eyebrow">Glossary</span><h1 class="h-l">' + esc(gl.title || "Glossary of distribution and field sales terms") + "</h1>" +
    '<p class="lead">' + esc(gl.intro || "Plain-language meanings of the words used in sales, distribution and retail execution, from primary sales to strike rate.") + "</p></div>" +
    '<nav class="sx-az" aria-label="Jump to letter">' + L.map((x) => '<a href="#letter-' + (x === "#" ? "0" : x.toLowerCase()) + '">' + esc(x) + "</a>").join("") + "</nav>" +
    L.map((x) => '<h2 id="letter-' + (x === "#" ? "0" : x.toLowerCase()) + '">' + esc(x) + "</h2><dl>" +
      groups.get(x).map((t) => '<div class="sx-t" id="' + t.id + '"><dt>' + esc(t.term) + "</dt><dd>" + esc(t.definition) + "</dd></div>").join("") + "</dl>").join("") +
    '<p style="margin-top:48px">Have a question we have not covered? <a href="/contact" style="color:var(--ei,#3fd6cb);font-weight:600">Talk to our team &rarr;</a></p>' +
    "</div></section>\n";
  // the template's own script drives its animations and would fail here: keep only theme, header and menus
  const tail = tpl.slice(b).replace(/<!--seo-extras-->[\s\S]*?<!--\/seo-extras-->\n?/g, "").replace(/<script>[\s\S]*?<\/script>\n?/g, "");
  return tpl.slice(0, a) + body + tail.replace(/<\/body>/, PAGE_JS + "\n</body>");
}
const PAGE_JS = "<script>(()=>{const $=s=>document.querySelector(s),root=document.documentElement;" +
  "try{const t=localStorage.getItem('theme');if(t)root.dataset.theme=t}catch(e){}" +
  "const tb=$('#themeBtn');tb&&tb.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light';try{localStorage.setItem('theme',root.dataset.theme)}catch(e){}});" +
  "const hdr=$('#hdr'),dd=$('#dd'),ddb=$('.dd-btn');" +
  // no dark hero behind the header on this page: always use the header's solid ('scrolled') look
  "if(hdr){const on=()=>{hdr.classList.add('scrolled');if(dd&&!dd.matches(':hover'))dd.classList.remove('open')};addEventListener('scroll',on,{passive:true});on()}" +
  "if(dd&&ddb){ddb.addEventListener('click',e=>{e.stopPropagation();const o=dd.classList.toggle('open');ddb.setAttribute('aria-expanded',o)});dd.addEventListener('mouseenter',()=>{if(matchMedia('(hover:hover)').matches)dd.classList.add('open')});dd.addEventListener('mouseleave',()=>dd.classList.remove('open'));document.addEventListener('click',()=>dd.classList.remove('open'))}" +
  "const bu=$('#burger'),mn=$('#mnav');if(bu&&mn)bu.addEventListener('click',()=>{const o=mn.classList.toggle('open');bu.setAttribute('aria-expanded',o)})})();</script>";
function glossaryLd(gl, url) {
  const used = new Set();
  return { "@type": "DefinedTermSet", "@id": url + "#terms", name: gl.title || "Glossary of distribution and field sales terms", url,
    hasDefinedTerm: sortTerms(gl.terms).map((t) => ({ "@type": "DefinedTerm", name: t.term, description: t.definition, url: url + "#" + termId(t.term, used), inDefinedTermSet: url + "#terms" })) };
}

module.exports = {
  cleanTracking, trackingTags, SEED_REDIRECTS, cleanRedirects, redirectFiles, normFrom,
  youtubeId, cleanExtras, hasExtras, extrasHtml, pageFaqs, faqLd, videoLd, placeExtras,
  SEED_GLOSSARY, cleanGlossary, glossaryHtml, glossaryLd, PAGE_JS
};
