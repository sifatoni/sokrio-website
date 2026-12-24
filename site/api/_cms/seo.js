// SEO for the whole site: page titles/descriptions/share tags, structured data (JSON-LD), sitemap.xml, robots.txt.
// Used by the admin (Admin -> SEO, and every blog/job/case-study save) and by tools/apply_seo.js on a computer.
//
// Settings live in cms/seo.json: { global: {...}, pages: [{ path, pageName, title, description, keywords, ogImage,
//   noIndex, sitemapInclude, sitemapPriority, changeFreq, orig }] }
// Blog posts, jobs and case studies take their tags from their own fields (title, meta title/description, image).
//
// The older pages are Next.js pages: their <head> values also sit in a script ("self.__next_f.push") that the browser
// compares with the HTML. Both copies are changed together, so the page loads without errors.
"use strict";
const U = require("./util");
const M = require("./seo-more");
const PRE = require("./prerender");
const PG = require("./pages");

const DOMAIN = "https://sokrio.com";
const SHARE = "/images/og/sokrio-share.png";
const LOGO = "/images/og/sokrio-logo.png";
const DEFAULT_ROBOTS = "User-Agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/cms\n\nSitemap: " + DOMAIN + "/sitemap.xml\n";

const PAGES = [
  ["/", "Home", 1.0, "weekly"],
  ["/dms", "Sokrio DMS", 0.9, "monthly"],
  ["/executive-intelligence", "Executive Intelligence", 0.9, "monthly"],
  ["/sokrio-radar", "Sokrio Radar", 0.9, "monthly"],
  ["/sales-force-automation", "Sales Force Automation", 0.9, "monthly"],
  ["/secondary-sales-tracking", "Secondary Sales Tracking", 0.9, "monthly"],
  ["/field-force-tracking", "Field Force Tracking", 0.9, "monthly"],
  ["/industries", "Industries", 0.9, "monthly"],
  ["/features", "Features", 0.8, "monthly"],
  ["/use-cases", "Use Cases", 0.8, "monthly"],
  ["/pricing", "Pricing", 0.8, "monthly"],
  ["/results", "Results", 0.8, "monthly"],
  ["/blogs", "Blog", 0.8, "weekly"],
  ["/careers", "Careers", 0.6, "weekly"],
  ["/contact", "Contact", 0.7, "yearly"],
  ["/privacy-policy", "Privacy Policy", 0.3, "yearly"],
  ["/refund-policy", "Refund Policy", 0.3, "yearly"],
  ["/terms-and-conditions", "Terms and Conditions", 0.3, "yearly"],
  ["/glossary", "Glossary", 0.6, "monthly"]
];
// pages this module writes itself (not copied from sokrio.com or a design file)
const BUILT = {
  ...PG.WRITTEN,
  "/glossary": { title: "Glossary: Distribution & Field Sales Terms | Sokrio", description: "Plain-language meanings of distribution and field sales terms: primary and secondary sales, beat plans, strike rate, LPC, ECO and more." }
};
const PRODUCTS = {
  "/dms": "Sokrio DMS",
  "/sales-force-automation": "Sokrio Sales Force Automation (SFA)",
  "/executive-intelligence": "Sokrio Executive Intelligence",
  "/sokrio-radar": "Sokrio Radar"
};
// a new blog post / job / case study gets a copy of one of these pages (same as the old catch-all rewrites)
const TEMPLATES = {
  blogs: "site/blogs/what-is-a-distribution-management-system-dms/index.html",
  careers: "site/careers/devops/index.html",
  results: "site/results/sales-increase/index.html",
  glossary: "site/dms/index.html"   // header, footer and styles of a new design page
};
const GEN = '<meta name="sokrio-page" content="generated" data-seo="1">';

const fileOf = (p) => "site" + (p === "/" ? "" : p) + "/index.html";
const abs = (u) => !u ? "" : /^https?:\/\//i.test(u) ? u : DOMAIN + (u.startsWith("/") ? "" : "/") + u;
const str = (v) => (v == null ? "" : String(v)).trim();
const isNone = (v) => v == null || v === "" || v === "None" || v === "null";

// ---------- reading and changing <head>
function unesc(s) {
  return String(s).replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const headEnd = (html) => { const i = html.indexOf("</head>"); return i < 0 ? html.length : i; };
const isNext = (html) => html.includes("self.__next_f");

// the form a value has inside the Next.js script
function payloadEsc(v) {
  return JSON.stringify(JSON.stringify(String(v)).slice(1, -1)).slice(1, -1)
    .replace(/&/g, "\\u0026").replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}
function payloadForms(v) {
  const a = payloadEsc(v), b = JSON.stringify(JSON.stringify(String(v)).slice(1, -1)).slice(1, -1);
  return a === b ? [a] : [a, b];
}

function tagRe(kind, key) {
  if (kind === "title") return /<title>([\s\S]*?)<\/title>/;
  if (kind === "link") return new RegExp('<link rel="' + reEsc(key) + '" href="([^"]*)"[^>]*>');
  return new RegExp('<meta ' + kind + '="' + reEsc(key) + '" content="([^"]*)"[^>]*>');
}
function read(html, kind, key) {
  const m = tagRe(kind, key).exec(html.slice(0, headEnd(html)));
  return m ? unesc(m[1]) : null;
}

// start of a tag in the Next.js script, e.g.  [\"$\",\"title\",\"1\",{\"children\":\"   or   {\"name\":\"description\",\"content\":\"
function pre(kind, key) {
  return kind === "title" ? '\\[\\\\"\\$\\\\",\\\\"title\\\\",\\\\"\\d+\\\\",\\{\\\\"children\\\\":\\\\"' : '\\{\\\\"' + kind + '\\\\":\\\\"' + reEsc(key) + '\\\\",\\\\"content\\\\":\\\\"';
}

// change a tag that is already on the page; false if the page does not have it (or it cannot be changed safely)
function setExisting(html, kind, key, value) {
  const he = headEnd(html);
  const head = html.slice(0, he), rest = html.slice(he);
  const m = tagRe(kind, key).exec(head);
  if (!m) return null;
  const old = unesc(m[1]);
  if (old === value) return html;
  let out = rest;
  if (isNext(html) && kind !== "link") {
    let hit = false;
    for (const f of payloadForms(old)) {
      const re = new RegExp("(" + pre(kind, key) + ")" + reEsc(f) + '(\\\\"\\})', "g");
      const n = out.replace(re, (x, a, b) => a + payloadEsc(value) + b);
      if (n !== out) { out = n; hit = true; break; }
    }
    if (!hit) {
      // the two copies already differ: find the script copy by the tag name alone (only when there is exactly one)
      const re = new RegExp("(" + pre(kind, key) + ')[\\s\\S]*?(?<!\\\\)(\\\\"\\})', "g");
      const all = out.match(re) || [];
      if (all.length > 1) return null;   // unclear which one: leave the tag alone
      if (all.length === 1) out = out.replace(re, (x, a, b) => a + payloadEsc(value) + b);
      // none: the tag is only in the HTML, so changing the HTML is enough
    }
  }
  const tag = m[0];
  const nt = kind === "title" ? "<title>" + U.esc(value) + "</title>" : tag.replace(/(content|href)="[^"]*"/, (x, a) => a + '="' + U.esc(value) + '"');
  return head.slice(0, m.index) + nt + head.slice(m.index + tag.length) + out;
}

// navigation data (__rsc.txt) next to a page
const rscOf = (file) => file.replace(/index\.html$/, "__rsc.txt");
// the title and meta tags inside navigation data, set to the values in the page's own <head>
function rscHead(rsc, html) {
  const J = (v) => JSON.stringify(String(v)).slice(1, -1);
  const S = '((?:[^"\\\\]|\\\\.)*)';
  return rsc
    .replace(new RegExp('(\\["\\$","title","\\d+",\\{"children":")' + S + '(")', "g"), (x, a, b, c) => { const v = read(html, "title"); return v == null ? x : a + J(v) + c; })
    .replace(new RegExp('(\\{"(name|property)":"([^"\\\\]+)","content":")' + S + '(")', "g"), (x, a, kind, key, b, c) => { const v = read(html, kind, key); return v == null ? x : a + J(v) + c; })
    .replace(new RegExp('(\\{"rel":"canonical","href":")' + S + '(")', "g"), (x, a, b, c) => { const v = read(html, "link", "canonical"); return v == null ? x : a + J(v) + c; });
}

/**
 * Put SEO values on one page.  v = { title, description, keywords, image, url, type, robots, siteName, twitterSite, jsonld: [] }
 * Values that exist on the page are changed in place; missing ones are added (marked data-seo, so the next run replaces them).
 */
function applyHead(html, v) {
  let h = html.replace(/<(?:meta|link)\b[^>]*\bdata-seo\b[^>]*>/g, "").replace(/<script\b[^>]*\bdata-seo\b[^>]*>[\s\S]*?<\/script>/g, "");
  const add = [];
  const warn = [];
  const want = [
    ["title", "", v.title],
    ["meta name", "description", v.description],
    ["meta name", "keywords", v.keywords],
    ["meta name", "robots", v.robots],
    ["link", "canonical", v.url],
    ["meta property", "og:type", v.type],
    ["meta property", "og:url", v.url],
    ["meta property", "og:site_name", v.siteName],
    ["meta property", "og:title", v.title],
    ["meta property", "og:description", v.description],
    ["meta property", "og:image", v.image],
    ["meta property", "og:image:alt", v.image ? v.imageAlt || v.title : ""],
    ["meta name", "twitter:card", "summary_large_image"],
    ["meta name", "twitter:title", v.title],
    ["meta name", "twitter:description", v.description],
    ["meta name", "twitter:image", v.image],
    ["meta name", "twitter:site", v.twitterSite]
  ];
  if (v.imageW) want.push(["meta property", "og:image:width", String(v.imageW)], ["meta property", "og:image:height", String(v.imageH)]);
  for (const [k0, key, val] of want) {
    if (!val) continue;
    const kind = k0 === "title" ? "title" : k0 === "link" ? "link" : k0.split(" ")[1];
    const r = setExisting(h, kind, key, val);
    if (r != null) { h = r; continue; }
    if (read(h, kind, key) != null) { warn.push(key || "title"); continue; }   // there but locked: keep it as it is
    if (kind === "title") add.push("<title>" + U.esc(val) + "</title>");
    else if (kind === "link") add.push('<link rel="' + key + '" href="' + U.esc(val) + '" data-seo="1">');
    else add.push("<meta " + kind + '="' + key + '" content="' + U.esc(val) + '" data-seo="1">');
  }
  if (v.generated) add.unshift(GEN);
  for (const t of v.extraHead || []) add.push(t);
  for (const j of v.jsonld || []) add.push('<script type="application/ld+json" data-seo="1">' + JSON.stringify(j).replace(/</g, "\\u003c") + "</script>");
  if (add.length) { const i = headEnd(h); h = h.slice(0, i) + add.join("") + h.slice(i); }
  return { html: h, warn };
}

// ---------- structured data
function org() {
  return {
    "@type": "Organization", "@id": DOMAIN + "/#organization", name: "Sokrio", legalName: "Sokrio Technologies Ltd.",
    url: DOMAIN + "/", logo: { "@type": "ImageObject", url: DOMAIN + LOGO, width: 512, height: 512 },
    email: "info@sokrio.com", telephone: "+8801896270280",
    address: { "@type": "PostalAddress", streetAddress: "House 8, Road 2/B, Sector 4, Uttara", addressLocality: "Dhaka", postalCode: "1230", addressCountry: "BD" },
    description: "Sokrio builds distribution management, sales force automation and business intelligence software for FMCG and other consumer brands in Bangladesh.",
    areaServed: { "@type": "Country", name: "Bangladesh" },
    knowsAbout: ["Distribution management system", "Sales force automation", "Field force tracking", "Secondary sales", "FMCG distribution", "Route to market", "Social listening"],
    award: ["Bangladesh ICT & Innovation Award 2026 - Champion, Organization Business Services Category"],
    contactPoint: [{ "@type": "ContactPoint", contactType: "sales", email: "info@sokrio.com", telephone: "+8801896270280", areaServed: "BD", availableLanguage: ["en", "bn"] }],
    sameAs: ["https://www.facebook.com/sokriotech", "https://www.linkedin.com/company/sokrio-technologies-ltd/", "https://www.youtube.com/@sokriotechbd3335"]
  };
}
const ld = (graph) => ({ "@context": "https://schema.org", "@graph": graph });
function crumbs(list) {
  return { "@type": "BreadcrumbList", itemListElement: list.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(url) })) };
}

// ---------- settings
function defaultPage(p, html) {
  const d = PAGES.find((x) => x[0] === p) || [p, p, 0.5, "monthly"];
  const cur = { title: read(html || "", "title") || "", description: read(html || "", "name", "description") || "", keywords: read(html || "", "name", "keywords") || "" };
  return { path: p, pageName: d[1], ...cur, ogImage: "", noIndex: false, sitemapInclude: true, sitemapPriority: d[2], changeFreq: d[3], updatedAt: U.now(), orig: cur };
}

async function loadSettings(readBuf) {
  let s = null;
  try { const b = await readBuf("cms/seo.json"); if (b) s = JSON.parse(b.toString("utf8")); } catch (e) { s = null; }
  s = s || {};
  const pages = Array.isArray(s.pages) ? s.pages : [];
  const missing = PAGES.filter((x) => !pages.some((p) => p.path === x[0]));
  const htmls = await Promise.all(missing.map((x) => readBuf(fileOf(x[0]))));
  missing.forEach((x, i) => {
    if (htmls[i]) pages.push(defaultPage(x[0], htmls[i].toString("utf8")));
    else if (BUILT[x[0]]) { const p = defaultPage(x[0], ""); p.title = p.orig.title = BUILT[x[0]].title; p.description = p.orig.description = BUILT[x[0]].description; p.faqs = (BUILT[x[0]].faqs || []).map((f) => ({ ...f })); p.faqTitle = BUILT[x[0]].faqTitle || ""; pages.push(p); }
  });
  for (const p of pages) { if (!Array.isArray(p.faqs)) p.faqs = []; if (!Array.isArray(p.videos)) p.videos = []; }
  pages.sort((a, b) => PAGES.findIndex((x) => x[0] === a.path) - PAGES.findIndex((x) => x[0] === b.path));
  const home = pages.find((p) => p.path === "/") || {};
  const g = {
    siteTitle: (home.orig && home.orig.title) || "Sokrio",
    siteDescription: (home.orig && home.orig.description) || "",
    keywords: "Sales force automation, Distribution management system, DMS, SFA, FMCG distribution, Bangladesh",
    ogImage: SHARE, twitterHandle: "", robotsTxtContent: DEFAULT_ROBOTS,
    ga4Id: "", googleVerification: "", bingVerification: "",
    ...(s.global || {})
  };
  if (!Array.isArray(g.redirects)) g.redirects = M.SEED_REDIRECTS.map((r) => ({ ...r }));
  const gl = s.glossary && Array.isArray(s.glossary.terms) ? s.glossary : { title: "", intro: "", terms: M.SEED_GLOSSARY.map((t) => ({ ...t })) };
  return { global: g, pages, glossary: gl };
}

// what the admin screen shows (it fills empty fields with its own defaults, so send a space for "none")
function forAdmin(s) {
  const g = { ...s.global };
  if (!g.twitterHandle) g.twitterHandle = " ";
  delete g.redirects;   // shown in the Redirects tab (seo/extra)
  const pages = s.pages.map((p) => { const o = { ...p }; delete o.orig; delete o.faqs; delete o.videos; delete o.faqTitle; delete o.videoTitle; return o; });
  return { global: g, pages };
}

function cleanPage(b, old) {
  const n = (x, d) => (x === undefined ? d : x);
  const pr = Number(n(b.sitemapPriority, old.sitemapPriority));
  return {
    ...old,
    title: str(n(b.title, old.title)), description: str(n(b.description, old.description)), keywords: str(n(b.keywords, old.keywords)),
    ogImage: str(n(b.ogImage, old.ogImage)), noIndex: n(b.noIndex, old.noIndex) === true || b.noIndex === "true",
    sitemapInclude: n(b.sitemapInclude, old.sitemapInclude) !== false && b.sitemapInclude !== "false",
    sitemapPriority: isFinite(pr) ? Math.min(1, Math.max(0.1, Math.round(pr * 10) / 10)) : 0.5,
    changeFreq: ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"].includes(b.changeFreq) ? b.changeFreq : old.changeFreq,
    updatedAt: U.now()
  };
}
function cleanGlobal(b, old) {
  const o = { ...old };
  for (const k of ["siteTitle", "siteDescription", "keywords", "ogImage", "twitterHandle"]) if (b[k] !== undefined) o[k] = str(b[k]);
  if (o.twitterHandle && !o.twitterHandle.startsWith("@")) o.twitterHandle = "@" + o.twitterHandle;
  if (b.robotsTxtContent !== undefined) o.robotsTxtContent = String(b.robotsTxtContent).replace(/\r\n/g, "\n").trim() + "\n";
  return o;
}

// ---------- values for each kind of page
function imgInfo(g, own) {
  const img = own || g.ogImage || SHARE;
  return { image: abs(img), imageW: img === SHARE ? 1200 : 0, imageH: img === SHARE ? 630 : 0 };
}
function staticValues(p, g) {
  const o = p.orig || {};
  const v = {
    title: p.title || o.title || g.siteTitle, description: p.description || o.description || g.siteDescription,
    keywords: p.keywords || o.keywords || g.keywords, url: DOMAIN + (p.path === "/" ? "/" : p.path), type: "website",
    robots: p.noIndex ? "noindex, follow" : "index, follow, max-image-preview:large", siteName: "Sokrio", twitterSite: g.twitterHandle,
    ...imgInfo(g, p.ogImage)
  };
  const graph = [];
  if (p.path === "/") {
    graph.push(org(), { "@type": "WebSite", "@id": DOMAIN + "/#website", url: DOMAIN + "/", name: "Sokrio", description: v.description, publisher: { "@id": DOMAIN + "/#organization" }, inLanguage: "en" });
  } else {
    graph.push({ "@type": "WebPage", "@id": v.url + "#webpage", url: v.url, name: v.title, description: v.description, isPartOf: { "@id": DOMAIN + "/#website" }, publisher: { "@id": DOMAIN + "/#organization" }, inLanguage: "en" });
    graph.push(crumbs([["Home", "/"], [p.pageName, p.path]]));
  }
  if (PRODUCTS[p.path]) {
    graph.push({ "@type": "SoftwareApplication", name: PRODUCTS[p.path], applicationCategory: "BusinessApplication", operatingSystem: "Web, Android",
      description: v.description, url: v.url, publisher: { "@id": DOMAIN + "/#organization" },
      offers: { "@type": "Offer", url: DOMAIN + "/contact", availability: "https://schema.org/InStock", description: "Pricing on request" } });
  }
  v.jsonld = [ld(graph)];
  return v;
}

const plain = (h) => unesc(String(h || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
function clip(s, n) { s = str(s); if (s.length <= n) return s; const c = s.slice(0, n - 1); return c.slice(0, Math.max(c.lastIndexOf(" "), n - 20)).replace(/[\s,;:.-]+$/, "") + "…"; }

function postValues(x, g) {
  const url = DOMAIN + "/blogs/" + x.slug;
  const title = !isNone(x.metaTitle) ? x.metaTitle : x.title + " | Sokrio Blog";
  const description = !isNone(x.metaDescription) ? x.metaDescription : !isNone(x.excerpt) ? x.excerpt : clip(plain(x.content).replace(/\[[^\]]*\]/g, " ").replace(/\|/g, " ").replace(/\s+/g, " "), 160);
  const kw = !isNone(x.metaKeywords) ? x.metaKeywords : (x.tags || []).map((t) => t.name || t).filter(Boolean).join(", ") || g.keywords;
  const v = { title, description, keywords: kw, url, type: "article", robots: "index, follow, max-image-preview:large", siteName: "Sokrio", twitterSite: g.twitterHandle, imageAlt: x.title, ...imgInfo(g, [x.bannerImage, x.featuredImage].find((i) => !isNone(i)) || "") };
  v.jsonld = [ld([
    { "@type": "BlogPosting", "@id": url + "#article", headline: clip(x.title, 110), description, image: v.image, url, mainEntityOfPage: url,
      datePublished: x.publishedAt || x.createdAt, dateModified: x.updatedAt || x.publishedAt || x.createdAt,
      author: { "@type": "Organization", name: (x.author && x.author.name) || "Sokrio Team", url: DOMAIN + "/" },
      publisher: { "@type": "Organization", name: "Sokrio", logo: { "@type": "ImageObject", url: DOMAIN + LOGO } },
      keywords: kw, inLanguage: "en" },
    crumbs([["Home", "/"], ["Blog", "/blogs"], [x.title, "/blogs/" + x.slug]])
  ])];
  return v;
}

const EMP = { FULL_TIME: "FULL_TIME", PART_TIME: "PART_TIME", CONTRACT: "CONTRACTOR", CONTRACTOR: "CONTRACTOR", INTERNSHIP: "INTERN", INTERN: "INTERN", TEMPORARY: "TEMPORARY" };
function jobValues(x, g) {
  const url = DOMAIN + "/careers/" + x.id;
  // written from the job's own fields: the start of the job text is mostly the title again
  const kind = [String(x.employmentType || "").toLowerCase().replace(/_/g, "-"), String(x.workplace || "").toLowerCase()].filter((s) => s && s !== "none").join(", ");
  const last = x.applicationEndDate ? new Date(x.applicationEndDate) : null;
  const description = !isNone(x.summary) ? clip(plain(x.summary), 155) : clip(x.title + " job at Sokrio, " + (isNone(x.location) ? "Dhaka, Bangladesh" : x.location) + "." + (kind ? " " + kind[0].toUpperCase() + kind.slice(1) + "." : "") +
    (x.status !== "OPEN" ? "" : last && !isNaN(last) ? " Apply online by " + last.toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" }) + "." : " Apply online."), 160);
  const v = { title: x.title + " | Sokrio Careers", description, keywords: "Sokrio careers, jobs in Dhaka, " + x.title, url, type: "website",
    robots: x.status === "OPEN" ? "index, follow, max-image-preview:large" : "noindex, follow", siteName: "Sokrio", twitterSite: g.twitterHandle, ...imgInfo(g, "") };
  const graph = [crumbs([["Home", "/"], ["Careers", "/careers"], [x.title, "/careers/" + x.id]])];
  if (x.status === "OPEN") {
    const loc = String(x.location || "Dhaka").split(/[(,]/)[0].trim() || "Dhaka";
    const jp = { "@type": "JobPosting", title: x.title, description: x.description || description, datePosted: x.applicationStartDate || x.createdAt,
      employmentType: EMP[String(x.employmentType || "").toUpperCase()] || undefined,
      hiringOrganization: { "@type": "Organization", name: "Sokrio Technologies Ltd.", sameAs: DOMAIN + "/", logo: DOMAIN + LOGO },
      jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: loc, addressRegion: "Dhaka", addressCountry: "BD" } },
      directApply: true, url };
    if (x.applicationEndDate) jp.validThrough = x.applicationEndDate;
    // Workplace = Remote (admin job form): a work-from-home job, open to people in Bangladesh
    if (/remote/i.test((x.location || "") + " " + (x.workplace || ""))) {
      jp.jobLocationType = "TELECOMMUTE";
      jp.applicantLocationRequirements = { "@type": "Country", name: "Bangladesh" };
    }
    graph.push(jp);
  }
  v.jsonld = [ld(graph)];
  return v;
}

function caseValues(x, g) {
  const url = DOMAIN + "/results/" + x.slug;
  const title = !isNone(x.metaTitle) ? x.metaTitle : x.metric + " | Sokrio Case Study";
  const description = !isNone(x.metaDescription) ? x.metaDescription : clip([x.subtitle, plain(x.clientBackground)].filter((s) => !isNone(s)).join(". "), 160);
  const v = { title, description, keywords: !isNone(x.metaKeywords) ? x.metaKeywords : "Sokrio case study, " + (x.industry || "FMCG") + ", distribution management",
    url, type: "article", robots: "index, follow, max-image-preview:large", siteName: "Sokrio", twitterSite: g.twitterHandle, imageAlt: x.metric, ...imgInfo(g, isNone(x.image) ? "" : x.image) };
  v.jsonld = [ld([
    { "@type": "Article", "@id": url + "#article", headline: clip(x.metric, 110), description, image: v.image, url, mainEntityOfPage: url,
      datePublished: x.createdAt, dateModified: x.updatedAt || x.createdAt,
      author: { "@type": "Organization", name: "Sokrio", url: DOMAIN + "/" }, publisher: { "@type": "Organization", name: "Sokrio", logo: { "@type": "ImageObject", url: DOMAIN + LOGO } } },
    crumbs([["Home", "/"], ["Results", "/results"], [x.metric, "/results/" + x.slug]])
  ])];
  return v;
}

// ---------- sitemap
function sitemap(s, items, today) {
  const rows = [];
  const day = (d) => String(d || today).slice(0, 10);
  for (const p of s.pages) if (p.sitemapInclude !== false && !p.noIndex) rows.push([DOMAIN + (p.path === "/" ? "/" : p.path), day(p.updatedAt), p.changeFreq, p.sitemapPriority]);
  for (const x of items.posts) rows.push([DOMAIN + "/blogs/" + x.slug, day(x.updatedAt || x.publishedAt), "weekly", 0.7]);
  for (const x of items.cases) rows.push([DOMAIN + "/results/" + x.slug, day(x.updatedAt || x.createdAt), "monthly", 0.7]);
  for (const x of items.jobs.filter((j) => j.status === "OPEN")) rows.push([DOMAIN + "/careers/" + x.id, day(x.updatedAt || x.createdAt), "weekly", 0.6]);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    rows.map(([loc, lm, cf, pr]) => "  <url><loc>" + U.esc(loc) + "</loc><lastmod>" + lm + "</lastmod><changefreq>" + cf + "</changefreq><priority>" + Number(pr).toFixed(1) + "</priority></url>").join("\n") +
    "\n</urlset>\n";
}

/**
 * Work out every file that changes.
 *   readBuf(path)  -> Buffer | null
 *   items          -> { posts, jobs, cases } (already filtered: published posts, OPEN/CLOSED jobs, active case studies)
 *   opts.only      -> optional set of page paths to rebuild (e.g. one blog post); sitemap is always rebuilt
 *   opts.gone      -> page paths of items that no longer show (their generated copies are removed)
 */
async function build(readBuf, s, items, opts) {
  opts = opts || {};
  const files = [], warn = [];
  const today = new Date().toISOString().slice(0, 10);
  const jobs = [];
  const want = (p) => !opts.only || opts.only.has(p);
  for (const p of s.pages) if (want(p.path)) jobs.push({ path: p.path, values: staticValues(p, s.global), page: p });
  for (const x of items.posts) if (want("/blogs/" + x.slug)) jobs.push({ path: "/blogs/" + x.slug, values: postValues(x, s.global), tpl: TEMPLATES.blogs, body: () => PRE.postHtml(x, items.posts), key: x.slug });
  for (const x of items.jobs) if (want("/careers/" + x.id)) jobs.push({ path: "/careers/" + x.id, values: jobValues(x, s.global), tpl: TEMPLATES.careers, body: () => PRE.jobHtml(x), key: x.id });
  for (const x of items.cases) if (want("/results/" + x.slug)) jobs.push({ path: "/results/" + x.slug, values: caseValues(x, s.global), tpl: TEMPLATES.results, body: () => PRE.caseHtml(x), key: x.slug, newOnly: true });

  const bufs = await Promise.all(jobs.map((j) => readBuf(fileOf(j.path))));
  const tpls = {};
  for (const j of jobs) if (j.tpl && !tpls[j.tpl]) tpls[j.tpl] = readBuf(j.tpl);
  for (let i = 0; i < jobs.length; i++) {
    const j = jobs[i];
    const orig = bufs[i] && bufs[i].toString("utf8");
    let src = orig;
    if (src && /<title>Moved \| Sokrio<\/title>/.test(src)) continue;   // a redirect page
    if (j.path === "/glossary") {
      // always written fresh: the header, footer and styles of a new design page around the list of terms
      const t = await readBuf(TEMPLATES.glossary);
      src = t && M.glossaryHtml(t.toString("utf8"), s.glossary);
      if (!src) continue;
      j.values.jsonld[0]["@graph"].push(M.glossaryLd(s.glossary, j.values.url));
    } else if (PG.WRITTEN[j.path]) {
      const t = await readBuf(TEMPLATES.glossary);
      src = t && PG.writtenHtml(j.path, M.placeExtras(t.toString("utf8"), ""), M.PAGE_JS);
      if (!src) continue;
    } else if (!src && j.tpl) { const t = await tpls[j.tpl]; if (!t) continue; src = t.toString("utf8"); j.values.generated = true; }
    else if (src && src.includes('name="sokrio-page" content="generated"')) j.values.generated = true;
    if (!src) continue;
    if (j.page && !isNext(src)) src = PG.enhance(src, j.path);
    // a copied page: its script must carry this item's own address (React compares it with the HTML)
    if (j.values.generated && j.tpl) {
      const from = j.tpl.split("/").slice(-2, -1)[0], to = j.path.split("/").pop();
      src = src.replace(/<script>self\.__next_f\.push\([\s\S]*?<\/script>/g, (x) => x.split(from).join(to));
    }
    // the text itself, inside the page's HTML (search engines read this; see prerender.js)
    if (j.body && (!j.newOnly || j.values.generated)) src = PRE.detail(src, j.key, j.body());
    else if (j.page) src = PRE.lists(src, j.path, items);
    j.values.extraHead = M.trackingTags(s.global, j.path === "/");
    if (j.page) {
      // FAQs and videos (Admin -> SEO -> FAQs & Videos): on the page, and in Google's structured data
      const graph = j.values.jsonld[0]["@graph"];
      let faqs = j.page.faqs || [];
      if (!isNext(src)) {
        src = M.placeExtras(src, M.extrasHtml(j.page));
        faqs = M.pageFaqs(src).concat(faqs);   // FAQs already written into the page (Home, DMS) + the admin's
        if ((j.page.videos || []).length) j.values.extraHead.push('<script src="/assets/seo-extras.js" defer data-seo="1"></script>');
      }
      if (faqs.length) graph.push(M.faqLd(faqs, j.values.url));
      for (const v of j.page.videos || []) graph.push(M.videoLd(v));
    }
    const r = applyHead(src, j.values);
    r.warn.forEach((w) => warn.push(j.path + ": " + w));
    if (r.html !== orig) files.push({ path: fileOf(j.path), content: r.html });
    // a generated page also needs its navigation data (__rsc.txt), or links to it log errors in the browser
    if (j.values.generated && j.tpl) {
      const rt = await readBuf(rscOf(j.tpl));
      if (rt) {
        const from = j.tpl.split("/").slice(-2, -1)[0], to = j.path.split("/").pop();
        const rsc = rscHead(rt.toString("utf8").split(from).join(to), r.html);
        const old = await readBuf(rscOf(fileOf(j.path)));
        if (!old || old.toString("utf8") !== rsc) files.push({ path: rscOf(fileOf(j.path)), content: rsc });
      }
    }
  }
  // generated copies of items that no longer show
  const gone = await Promise.all((opts.gone || []).map(async (p) => {
    const b = await readBuf(fileOf(p));
    return b && b.toString("utf8").includes('name="sokrio-page" content="generated"') ? p : null;
  }));
  for (const p of gone.filter(Boolean)) {
    files.push({ path: fileOf(p), content: null });
    if (await readBuf(rscOf(fileOf(p)))) files.push({ path: rscOf(fileOf(p)), content: null });
  }

  // FAQ / video sections of the older (Next.js) pages: added in the browser by assets/seo-extras.js
  const ex = {};
  for (const p of s.pages) if (M.hasExtras(p)) ex[p.path] = M.extrasHtml(p);
  const exOut = JSON.stringify(ex) + "\n", exOld = await readBuf("site/seo-extras.json");
  if (!exOld || exOld.toString("utf8") !== exOut) files.push({ path: "site/seo-extras.json", content: exOut });
  if (!opts.only || opts.redirects) files.push(...await M.redirectFiles(readBuf, s.global.redirects || [], s.pages.map((p) => p.path)));

  const sm = sitemap(s, items, today);
  const oldSm = await readBuf("site/sitemap.xml");
  if (!oldSm || oldSm.toString("utf8") !== sm) files.push({ path: "site/sitemap.xml", content: sm });
  const robots = s.global.robotsTxtContent || DEFAULT_ROBOTS;
  const oldR = await readBuf("site/robots.txt");
  if (!oldR || oldR.toString("utf8") !== robots) files.push({ path: "site/robots.txt", content: robots });
  return { files, warn };
}

// published items, from the admin lists (or the public API files before the admin has saved anything)
async function loadItems(readBuf) {
  const j = async (p) => { try { const b = await readBuf(p); return b ? JSON.parse(b.toString("utf8")) : null; } catch (e) { return null; } };
  const [cp, cj, cc, ap, aj, ac] = await Promise.all([j("cms/posts.json"), j("cms/jobs.json"), j("cms/content-case-studies.json"),
    j("site/api/v1/posts/public@limit=100.json"), j("site/api/v1/jobs.json"), j("site/api/v1/content/case-studies.json")]);
  const posts = ((cp && cp.posts) || (ap && ap.posts) || []);
  let jobs = (cj && cj.jobs);
  if (!jobs) jobs = (aj && aj.jobs) || [];
  const cases = ((cc && cc.caseStudies) || (ac && ac.caseStudies) || []);
  return shown({ posts, jobs, cases });
}
function shown(all) {
  const on = (v) => v === true || v === "true" || v === "True" || v === 1 || v === undefined;
  return {
    posts: (all.posts || []).filter((x) => x.status === "PUBLISHED" && x.slug),
    jobs: (all.jobs || []).filter((x) => (x.status === "OPEN" || x.status === "CLOSED") && x.id),
    cases: (all.cases || []).filter((x) => on(x.isActive) && x.slug)
  };
}

module.exports = { PAGES, DOMAIN, loadSettings, forAdmin, cleanPage, cleanGlobal, build, loadItems, shown, applyHead, payloadEsc, read, staticValues };
