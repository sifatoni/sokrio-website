/*
 * Admin backend for the Sokrio website copy (runs as a Vercel function at /api/cms/...).
 *
 * The /admin screens call /api/v1/...; site/portable.js sends those calls here (/api/cms/v1/...).
 * Saving = one commit to the site's GitHub repo; Vercel then republishes the site (about a minute).
 *   - full lists the admin edits:            cms/*.json            (in the repo, not published)
 *   - what the public pages read:            site/api/v1/...json   (rewritten on every save)
 *   - homepage Logos/Testimonials/Awards/FAQ: site/index.html      (rewritten when those change)
 *   - uploaded files:                        site/uploads/...
 *
 * Settings (Vercel -> Project -> Settings -> Environment Variables):
 *   ADMIN_EMAIL, ADMIN_PASSWORD   the Master Admin login (admin@sokrio.com works too, with the same password)
 *   KV_REST_API_URL, KV_REST_API_TOKEN   added by Vercel when the Upstash Redis database is connected (_cms/db.js):
 *                                 HR / Marketing / Sales logins (_cms/access.js), inquiries, newsletter subscribers
 *   GITHUB_TOKEN                  fine-grained token with "Contents: Read and write" on this repo only
 *   GITHUB_REPO, GITHUB_BRANCH    optional (default: the repo/branch Vercel deploys from)
 *   GA_SERVICE_ACCOUNT            Google service account key (JSON) that may read Google Analytics (_cms/analytics.js)
 *   AUTH_SECRET                   optional extra secret for login tokens
 *   SMTP_USER, SMTP_PASS          mailbox that emails each Contact page message (see _cms/mail.js for who gets what)
 * Contact page messages and newsletter sign-ups are emailed and also kept in the database (never in the repo).
 * Job applications and CVs are only emailed.
 * Works in the admin: Content (Logos, Testimonials, Awards, FAQs, Pricing, Case studies), Blog, Jobs, Media,
 * Settings -> General (maintenance mode), SEO (page titles/descriptions, share picture, sitemap, robots.txt).
 * With the database: Inquiries, Newsletter subscribers and drafts, Users & Roles. Notices are in the repo (cms/notices.json).
 * Not here: sending newsletter campaigns, Monitoring logs.
 */
"use strict";
const path = require("path");
const crypto = require("crypto");
const U = require("./_cms/util");
const A = require("./_cms/auth");
const { makeStore } = require("./_cms/store");
const { renderHome } = require("./_cms/home");
const { render: renderRich } = require("./_cms/rich");
const SEO = require("./_cms/seo");
const SEO_MORE = require("./_cms/seo-more");
const MAIL = require("./_cms/mail");
const ACCESS = require("./_cms/access");
const { makeDb, NOT_CONNECTED } = require("./_cms/db");
const DASH = require("./_cms/dashboard");
const GA = require("./_cms/analytics");
const REPORT = require("./_cms/report");

const API = "site/api/v1/";
const COLS = {
  logos: { key: "logos", home: true },
  testimonials: { key: "testimonials", home: true },
  awards: { key: "awards", home: true },
  faqs: { key: "faqs", home: true, activeOnly: true },
  "case-studies": { key: "caseStudies", activeOnly: true, detail: { dir: API + "content/case-studies/", key: "caseStudy" } }
};
const NOT_HERE = "This part of the admin is not available on this website.";

function fail(status, message) { const e = new Error(message); e.status = status; return e; }

function send(res, status, obj, extraHeaders) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (extraHeaders) for (const k in extraHeaders) res.setHeader(k, extraHeaders[k]);
  res.end(JSON.stringify(obj));
}

module.exports = async function handler(req, res) {
  const env = process.env, db = makeDb(env);
  try {
    const u = new URL(req.url, "http://x");
    let route = (u.searchParams.get("path") || u.pathname.replace(/^\/api\/cms\/?/, "")).replace(/^\/+|\/+$/g, "");
    u.searchParams.delete("path");
    route = route.replace(/^v1\//, "");
    const seg = route.split("/").filter(Boolean).map(decodeURIComponent);
    const method = req.method.toUpperCase();
    const secure = /https/.test(req.headers["x-forwarded-proto"] || "") || !/localhost|127\.0\.0\.1/.test(req.headers.host || "");

    // ---------- login
    if (seg[0] === "auth") {
      if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) throw fail(503, "Admin login is not set up yet. Add ADMIN_EMAIL and ADMIN_PASSWORD in the Vercel project settings, then redeploy.");
      if (seg[1] === "login" && method === "POST") {
        const b = U.parseJson(await U.readBody(req, 8 * 1024)), email = String(b.email || "").trim().toLowerCase().slice(0, 200), pw = String(b.password || "").slice(0, 200);
        const key = crypto.createHash("sha1").update(email + "|" + visitor(req)).digest("hex");
        // a database problem must never lock the Master Admin out, so it is ignored here
        if (db && await db.hit(key, 900).catch(() => 0) > 10) throw fail(429, "Too many tries. Please wait 15 minutes and try again.");
        let who = null;
        if (ACCESS.isMasterEmail(env, email)) {
          if (A.same(pw, env.ADMIN_PASSWORD)) { who = A.user(env); if (db) await db.put("logins", "admin", { at: U.now() }).catch(() => {}); }
        } else if (db) who = await ACCESS.signIn(db, email, pw);
        else throw fail(503, "Only the Master Admin can log in for now. " + NOT_CONNECTED);
        if (!who) { await new Promise((r) => setTimeout(r, 700)); throw fail(401, "Invalid email or password"); }
        if (db) await db.clear(key).catch(() => {});
        const t = A.tokens(env, who);
        return send(res, 200, { success: true, accessToken: t.accessToken, user: t.user }, { "Set-Cookie": A.cookie(t.refresh, A.REFRESH_SECONDS, secure) });
      }
      if (seg[1] === "refresh" && method === "POST") {
        const who = await userOf(env, db, A.verify(A.readCookie(req), env, "refresh"));
        if (!who) throw fail(401, "Session expired");
        const t = A.tokens(env, who);
        return send(res, 200, { success: true, accessToken: t.accessToken, user: t.user }, { "Set-Cookie": A.cookie(t.refresh, A.REFRESH_SECONDS, secure) });
      }
      if (seg[1] === "logout") return send(res, 200, { success: true }, { "Set-Cookie": A.cookie("", 0, secure) });
      throw fail(404, "Not found");
    }

    // ---------- the Contact page form (no login): emailed to the Sokrio team
    if (seg[0] === "content" && seg[1] === "contact" && !seg[2]) {
      if (method !== "POST") throw fail(405, "Not allowed");
      const r = await contactForm(env, db, U.parseJson(await U.readBody(req, 64 * 1024)), visitor(req));
      return send(res, r.status || 200, r.body);
    }

    // ---------- newsletter sign-up and job applications (no login): emailed; subscribers are also kept in the database
    if (seg[0] === "newsletter" && seg[1] === "subscribe" && !seg[2]) {
      if (method !== "POST") throw fail(405, "Not allowed");
      const r = await newsletterForm(env, db, U.parseJson(await U.readBody(req, 8 * 1024)), visitor(req));
      return send(res, r.status || 200, r.body);
    }
    if (seg[0] === "jobs" && seg[1] === "apply" && !seg[2]) {
      if (method !== "POST") throw fail(405, "Not allowed");
      if (!/multipart\/form-data/i.test(req.headers["content-type"] || "")) throw fail(400, "Bad request");
      const r = await jobApplication(env, db, U.parseMultipart(await U.readBody(req), req.headers["content-type"]), visitor(req));
      return send(res, r.status || 200, r.body);
    }

    // ---------- the monthly SEO report. Vercel calls this by itself (vercel.json -> crons). No login: it takes no input, tells nothing
    // about the website, and only sends a report that is due and not sent yet, always to the addresses in _cms/mail.js.
    if (seg[0] === "cron" && seg[1] === "seo-report") {
      if (env.CRON_SECRET && req.headers.authorization !== "Bearer " + env.CRON_SECRET) throw fail(401, "Not allowed");
      const r = await REPORT.cron(env, db, () => reportData(makeStore(env)));
      // only Vercel's own calls carry this; the admin shows when the last one came
      if (req.headers["x-vercel-cron-schedule"] || /^vercel-cron/i.test(req.headers["user-agent"] || "")) await REPORT.seen(db, r);
      return send(res, r.ok ? 200 : 503, { success: r.ok, did: r.did });
    }

    // ---------- everything else needs a login, and a role that may use that part (_cms/access.js)
    const user = await userOf(env, db, A.verify(A.bearer(req), env, "access"));
    if (!user) throw fail(401, "Please log in again");
    if (!ACCESS.mayUse(user, method, seg)) throw fail(403, "Your account does not have access to this part of the admin.");
    const store = makeStore(env);
    if (!store) throw fail(503, "Saving is not set up yet. Add GITHUB_TOKEN in the Vercel project settings, then redeploy.");
    const save = store.commit;
    store.commit = (files, message) => save(files, message + " (by " + user.email + ")");
    const ctx = { store, env, db, user, q: u.searchParams };
    const body = method === "GET" || method === "DELETE" ? {} :
      /multipart\/form-data/i.test(req.headers["content-type"] || "") ? U.parseMultipart(await U.readBody(req), req.headers["content-type"]) :
        U.parseJson(await U.readBody(req));

    const out = await route_(ctx, method, seg, body);
    return send(res, typeof out.status === "number" ? out.status : 200, out.body || out);
  } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(e);
    return send(res, status, { success: false, message: e.message || "Server error" });
  }
};

const visitor = (req) => String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "x";

// a checked login token -> the user it belongs to, as he or she is now
async function userOf(env, db, token) {
  if (!token) return null;
  if (token.sub === "admin") return A.user(env);
  return db ? ACCESS.current(db, token) : null;
}

async function route_(ctx, method, seg, body) {
  const [a, b, c] = seg;
  if (a === "settings" && (b === "users" || b === "roles")) return ACCESS.manage(ctx, method, seg, body);
  if (a === "content" && b === "inquiries") return inquiries(ctx, method, c, body);
  if (a === "newsletter") return newsletter(ctx, method, b, c, seg[3], body);
  if (a === "notices") return notices(ctx, method, b === "all" ? undefined : b, body);
  if (a === "dashboard" && b === "overview") return DASH.overview(ctx, { loadList, readJson, loadSeo: () => SEO.loadSettings(ctx.store.readBuf) });
  if (a === "analytics") return GA.handle(ctx, method, seg, () => pageTitles(ctx), (tag) => saveGoogleTag(ctx, tag));
  if (a === "seo-report") return REPORT.handle(ctx, method, seg, () => reportData(ctx.store));
  if (a === "content" && b === "pricing") return pricing(ctx, method, c, body);
  if (a === "content" && COLS[b]) return collection(ctx, b, method, c === "all" ? undefined : c, body);
  if (a === "jobs") return jobs(ctx, method, b === "all" ? undefined : b, body);
  if (a === "posts") return posts(ctx, method, b, c, body);
  if (a === "media") return media(ctx, method, b, body);
  if (a === "settings" && b === "site") return siteSettings(ctx, method, body);
  if (a === "seo") return seo(ctx, method, b, body);
  if (a === "dashboard") return { success: true, stats: null, data: [] };
  if (a === "system" && b === "health") return health(ctx);
  if (method === "GET") return { success: true, items: [], campaigns: [], subscribers: [], notices: [], inquiries: [], logs: [], users: [], roles: [], allPermissions: [], pages: [], seo: null, pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
  throw fail(501, NOT_HERE);
}

// page address -> readable title, for the Analytics page
// Admin -> Analytics -> Connect: the tag that proves to Google that the admin's own Google account belongs to this website
async function saveGoogleTag(ctx, tag) {
  const rb = ctx.store.readBuf, s = await SEO.loadSettings(rb);
  if (s.global.googleVerificationCms === tag) return false;   // already saved
  s.global.googleVerificationCms = tag;
  const r = await SEO.build(rb, s, await SEO.loadItems(rb), { only: new Set(["/"]) });
  await ctx.store.commit([{ path: "cms/seo.json", content: JSON.stringify(s, null, 1) }, ...r.files], "Admin: connect Search Console");
  return true;
}

async function pageTitles(ctx) {
  const [p, j] = await Promise.all([readJson(ctx.store, "site/api/v1/posts/public@limit=100.json"), readJson(ctx.store, "site/api/v1/jobs.json")]);
  const o = {};
  for (const x of (p && p.posts) || []) o["/blogs/" + x.slug] = x.title;
  for (const x of (j && j.jobs) || []) o["/careers/" + (x.slug || x.id)] = "Job: " + x.title;
  return o;
}

// what the monthly SEO report needs from the website itself: page names, the sitemap and the blog posts
async function reportData(store) {
  const [titles, map, p] = await Promise.all([pageTitles({ store }), store.readBuf("site/sitemap.xml"), readJson(store, "site/api/v1/posts/public@limit=100.json")]);
  return {
    titles, domain: SEO.DOMAIN, urls: [...String(map || "").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&")),
    posts: ((p && p.posts) || []).map((x) => ({ title: x.title, path: "/blogs/" + x.slug, at: x.publishedAt }))
  };
}

// Settings -> Monitoring: what this server can really measure
async function health(ctx) {
  const t0 = Date.now();
  let database = { status: "unhealthy", latencyMs: 0 };
  if (ctx.db) try { await ctx.db.get("health", "ping"); database = { status: "healthy", latencyMs: Date.now() - t0 }; } catch (e) {}
  const m = process.memoryUsage(), mb = (n) => Math.round((n || 0) / 1048576);
  return {
    success: true, status: database.status === "healthy" ? "healthy" : "degraded", timestamp: new Date().toISOString(), uptime: Math.round(process.uptime()),
    services: { api: { status: "healthy", latencyMs: Date.now() - t0 }, database, queues: { email: { waiting: 0, active: 0, completed: 0, failed: 0 } } },
    memory: { heapUsed: mb(m.heapUsed), heapTotal: mb(m.heapTotal), rss: mb(m.rss), external: mb(m.external) }
  };
}

// ---------- reading & saving
async function readJson(store, p) {
  const b = await store.readBuf(p);
  if (!b) return null;
  try { return JSON.parse(b.toString("utf8")); } catch (e) { return null; }
}
const J = (o) => JSON.stringify(o);

async function loadList(ctx, name, key, seed) {
  const m = await readJson(ctx.store, "cms/" + name + ".json");
  if (m && Array.isArray(m[key])) return m[key];
  return seed ? await seed() : [];
}

// ---------- Content: logos, testimonials, awards, faqs, case studies
async function collection(ctx, name, method, id, body) {
  const C = COLS[name];
  const items = await loadList(ctx, "content-" + name, C.key, async () => ((await readJson(ctx.store, API + "content/" + name + ".json")) || {})[C.key] || []);
  if (method === "GET") {
    if (id) { const it = items.find((x) => x.id === id || x.slug === id); if (!it) throw fail(404, "Not found"); return { success: true, [C.detail ? C.detail.key : "item"]: it }; }
    return { success: true, [C.key]: items.slice().sort(U.byOrder) };
  }
  let next = items.slice(), item = null;
  if (method === "POST" && !id) {
    item = { id: U.newId(), ...clean(body), createdAt: U.now(), updatedAt: U.now() };
    if (name === "case-studies") item.slug = uniqueSlug(body.slug || item.metric || "case-study", next);
    next.push(item);
  } else if ((method === "PUT" || method === "PATCH") && id) {
    const i = next.findIndex((x) => x.id === id); if (i < 0) throw fail(404, "Not found");
    item = next[i] = { ...next[i], ...clean(body), id: next[i].id, updatedAt: U.now() };
    if (name === "case-studies" && body.slug && body.slug !== items[i].slug) item.slug = uniqueSlug(body.slug, next.filter((x) => x.id !== id));
  } else if (method === "DELETE" && id) {
    if (!next.some((x) => x.id === id)) throw fail(404, "Not found");
    next = next.filter((x) => x.id !== id);
  } else throw fail(405, "Not allowed");

  const files = [{ path: "cms/content-" + name + ".json", content: J({ [C.key]: next }) }];
  const pub = next.filter((x) => !C.activeOnly || isTrue(x.isActive)).sort(U.byOrder);
  files.push({ path: API + "content/" + name + ".json", content: J({ success: true, [C.key]: pub }) });
  if (C.detail) {
    const keep = new Set(pub.map((x) => x.slug));
    pub.forEach((x) => files.push({ path: C.detail.dir + x.slug + ".json", content: J({ success: true, [C.detail.key]: x }) }));
    items.filter((x) => x.slug && !keep.has(x.slug)).forEach((x) => files.push({ path: C.detail.dir + x.slug + ".json", content: null }));
  }
  if (C.home) files.push(await homeFile(ctx, { [name]: next }));
  if (name === "case-studies") files.push(...await seoFiles(ctx, { cases: next },
    [item && item.slug, ...items.filter((x) => item ? x.id === item.id : x.id === id).map((x) => x.slug)].filter(Boolean).map((sl) => "/results/" + sl)));
  await ctx.store.commit(files.filter(Boolean), "Admin: " + method.toLowerCase().replace("post", "add").replace("put", "edit") + " " + name);
  return { success: true, [C.detail ? C.detail.key : name.replace(/s$/, "")]: item, message: "Saved. The website updates in about a minute." };
}

async function homeFile(ctx, changed) {
  const data = {};
  for (const n of ["logos", "testimonials", "awards", "faqs"]) {
    data[n] = changed[n] || await loadList(ctx, "content-" + n, COLS[n].key, async () => ((await readJson(ctx.store, API + "content/" + n + ".json")) || {})[COLS[n].key] || []);
  }
  const html = await ctx.store.readBuf("site/index.html");
  if (!html || !html.toString("utf8").includes('content="sokrio-new-design"')) return null;   // old homepage: nothing to rewrite
  const r = await renderHome(html.toString("utf8"), data, ctx.store.readBuf);
  return { path: "site/index.html", content: r.html };
}

function clean(b) {
  const o = { ...b }; delete o.id; delete o.createdAt; delete o.updatedAt;
  return o;
}
function isTrue(v) { return v === true || v === "true" || v === "True" || v === 1 || v === undefined; }
function uniqueSlug(s, list) {
  const base = U.slugify(s); let x = base, n = 2;
  while (list.some((i) => i.slug === x || i.id === x)) x = base + "-" + n++;
  return x;
}

// ---------- Pricing
async function pricing(ctx, method, id, body) {
  let m = await readJson(ctx.store, "cms/content-pricing.json");
  if (!m) { const p = (await readJson(ctx.store, API + "content/pricing.json")) || {}; m = { plans: p.plans || [], header: p.header || {} }; }
  if (method === "GET") return { success: true, plans: m.plans.slice().sort(U.byOrder), header: m.header };
  if (method !== "PUT" || !id) throw fail(405, "Not allowed");
  if (id === "header") m.header = { ...m.header, ...body };
  else {
    const i = m.plans.findIndex((x) => x.id === id); if (i < 0) throw fail(404, "Plan not found");
    m.plans[i] = { ...m.plans[i], ...clean(body), id, updatedAt: U.now() };
  }
  await ctx.store.commit([
    { path: "cms/content-pricing.json", content: J(m) },
    { path: API + "content/pricing.json", content: J({ success: true, plans: m.plans.slice().sort(U.byOrder), header: m.header }) }
  ], "Admin: edit pricing");
  return { success: true, header: m.header, message: "Saved. The website updates in about a minute." };
}

// ---------- Jobs (Careers)
async function jobs(ctx, method, id, body) {
  const list = await loadList(ctx, "jobs", "jobs", async () => {
    const pub = ((await readJson(ctx.store, API + "jobs.json")) || {}).jobs || [];
    const full = [];
    for (const j of pub) { const d = await readJson(ctx.store, API + "jobs/" + j.id + ".json"); full.push({ ...j, ...((d && d.job) || {}) }); }
    return full;
  });
  if (method === "GET") {
    if (id) { const j = list.find((x) => x.id === id); if (!j) throw fail(404, "Job not found"); return { success: true, job: j }; }
    const sent = ctx.db ? await ctx.db.counts("applied").catch(() => ({})) : {};
    return { success: true, jobs: list.map((j) => ({ ...j, _count: { applications: sent[j.id] || 0 } })) };
  }
  // the job title is the page's one main heading: big headings pasted into the text become second-level ones
  if (body && typeof body.description === "string") body.description = body.description.replace(/<(\/?)h1(?=[\s>])/gi, "<$1h2");
  let next = list.slice(), job = null;
  if (method === "POST" && !id) { job = { ...clean(body), id: uniqueSlug(body.title || "job", next), createdAt: U.now(), updatedAt: U.now() }; next.unshift(job); }
  else if (method === "PUT" && id) { const i = next.findIndex((x) => x.id === id); if (i < 0) throw fail(404, "Job not found"); job = next[i] = { ...next[i], ...clean(body), id, updatedAt: U.now() }; }
  else if (method === "DELETE" && id) next = next.filter((x) => x.id !== id);
  else throw fail(405, "Not allowed");

  const shown = next.filter((x) => x.status === "OPEN" || x.status === "CLOSED");
  const files = [
    { path: "cms/jobs.json", content: J({ jobs: next }) },
    { path: API + "jobs.json", content: J({ success: true, jobs: next.filter((x) => x.status === "OPEN") }) }
  ];
  shown.forEach((x) => files.push({ path: API + "jobs/" + x.id + ".json", content: J({ success: true, job: x }) }));
  list.filter((x) => !shown.some((s) => s.id === x.id)).forEach((x) => files.push({ path: API + "jobs/" + x.id + ".json", content: null }));
  files.push(...await seoFiles(ctx, { jobs: next }, ["/careers/" + (id || job.id)]));
  // a deleted job's own page goes too (careers/devops stays: it is the page new jobs are copied from)
  if (method === "DELETE" && id !== "devops") {
    for (const p of ["site/careers/" + id + "/index.html", "site/careers/" + id + "/__rsc.txt"]) {
      if (await ctx.store.readBuf(p).catch(() => null)) files.push({ path: p, content: null });
    }
  }
  await ctx.store.commit(files, "Admin: " + (method === "DELETE" ? "delete" : "save") + " job " + (id || job.id));
  return { success: true, job, message: "Saved. The website updates in about a minute." };
}

// ---------- Blog posts
async function posts(ctx, method, id, action, body) {
  const list = await loadList(ctx, "posts", "posts", async () => ((await readJson(ctx.store, API + "posts/public@limit=100.json")) || {}).posts || []);
  if (method === "GET") {
    if (id) { const p = list.find((x) => x.id === id || x.slug === id); if (!p) throw fail(404, "Post not found"); return { success: true, post: p }; }
    return { success: true, posts: list, pagination: { page: 1, limit: list.length, total: list.length, pages: 1 } };
  }
  let next = list.slice(), post = null;
  const tagObjs = (arr) => (arr || []).map((t) => (typeof t === "string" ? { id: "t-" + U.slugify(t), name: t, createdAt: U.now() } : t));
  if (method === "POST" && !id) {
    const author = (list[0] && list[0].author) || { id: "admin", email: "admin@sokrio.com", name: "Sokrio Team" };
    post = { ...clean(body), id: U.newId(), slug: uniqueSlug(body.slug || body.title, next), tags: tagObjs(body.tags), categories: tagObjs(body.categories),
      authorId: author.id, author, createdAt: U.now(), updatedAt: U.now(), publishedAt: body.status === "PUBLISHED" ? U.now() : null };
    next.unshift(post);
  } else if (id && (method === "PUT" || (method === "POST" && (action === "publish" || action === "archive")))) {
    const i = next.findIndex((x) => x.id === id); if (i < 0) throw fail(404, "Post not found");
    const old = next[i];
    const ch = method === "PUT" ? { ...clean(body), tags: tagObjs(body.tags), categories: tagObjs(body.categories) } : { status: action === "publish" ? "PUBLISHED" : "ARCHIVED" };
    if (ch.slug && ch.slug !== old.slug) ch.slug = uniqueSlug(ch.slug, next.filter((x) => x.id !== id));
    post = next[i] = { ...old, ...ch, id, updatedAt: U.now() };
    if (post.status === "PUBLISHED" && !post.publishedAt) post.publishedAt = U.now();
  } else if (method === "DELETE" && id) next = next.filter((x) => x.id !== id);
  else throw fail(405, "Not allowed");

  // the admin keeps image/table codes; the website gets real HTML
  // excerpt for the blog cards: plain text, without table/image codes or the table <style> block
  const excerpt = (h) => {
    const t = String(h || "").replace(/\[table\][\s\S]*?\[\/table\]/g, " ").replace(/\[image[^\]]*\]/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ")
      .replace(/<h\d[^>]*>[\s\S]*?<\/h\d>/g, " ").replace(/<\/(p|li)>/g, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
    return t.length > 160 ? t.slice(0, t.lastIndexOf(" ", 157)) + "..." : t;
  };
  const pub = next.filter((x) => x.status === "PUBLISHED").map((x) => ({ ...x, excerpt: x.excerpt || excerpt(x.content), content: renderRich(x.content) })).sort((x, y) => String(y.publishedAt || "").localeCompare(String(x.publishedAt || "")));
  const page = (n) => ({ success: true, posts: pub.slice(0, n), pagination: { page: 1, limit: n, total: pub.length, pages: Math.max(1, Math.ceil(pub.length / n)) } });
  const files = [
    { path: "cms/posts.json", content: J({ posts: next }) },
    { path: API + "posts/public.json", content: J(page(10)) },
    { path: API + "posts/public@limit=6.json", content: J(page(6)) },
    { path: API + "posts/public@limit=30.json", content: J(page(30)) },
    { path: API + "posts/public@limit=100.json", content: J(page(100)) },
    { path: API + "posts/public@featured=true&limit=2.json", content: J(page(2)) }
  ];
  pub.forEach((x) => files.push({ path: API + "posts/public/" + x.slug + ".json", content: J({ success: true, post: x }) }));
  list.filter((x) => x.slug && !pub.some((p) => p.slug === x.slug)).forEach((x) => files.push({ path: API + "posts/public/" + x.slug + ".json", content: null }));
  files.push(...await seoFiles(ctx, { posts: next }, [post && post.slug, ...list.filter((x) => x.id === id).map((x) => x.slug)].filter(Boolean).map((sl) => "/blogs/" + sl)));
  await ctx.store.commit(files, "Admin: " + (method === "DELETE" ? "delete" : "save") + " blog post " + ((post && post.slug) || id));
  return { success: true, post, message: "Saved. The website updates in about a minute." };
}

// ---------- Media library
const TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg", "image/avif": "avif", "application/pdf": "pdf" };
const MIME = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [v, k])); MIME.jpeg = "image/jpeg";

async function media(ctx, method, id, body) {
  const list = await loadList(ctx, "media", "media", async () => {
    const files = [...await ctx.store.list("site/uploads/"), ...await ctx.store.list("site/public/uploads/"), ...await ctx.store.list("site/images/")];
    return files.filter((f) => MIME[path.extname(f.path).slice(1).toLowerCase()]).map((f) => ({
      id: crypto.createHash("sha1").update(f.path).digest("hex").slice(0, 16), url: f.path.replace(/^site/, ""), originalName: path.basename(f.path),
      altText: null, size: f.size, mimeType: MIME[path.extname(f.path).slice(1).toLowerCase()], createdAt: "2026-12-03T00:00:00.000Z"
    }));
  });
  if (method === "GET" && !id) {
    const s = (ctx.q.get("search") || "").toLowerCase(), t = ctx.q.get("type") || "";
    let r = list.filter((x) => (!s || (x.originalName + " " + (x.altText || "")).toLowerCase().includes(s)) && (!t || (t === "image" ? /^image\//.test(x.mimeType) : !/^image\//.test(x.mimeType))));
    const lim = Math.min(Number(ctx.q.get("limit")) || 100, 500);
    return { success: true, media: r.slice(0, lim), pagination: { page: 1, limit: lim, total: r.length, pages: 1 } };
  }
  let next = list.slice(), item = null; const files = [];
  if (method === "POST" && (id === "upload" || id === "import-url")) {
    let data, type, name, alt = null;
    if (id === "upload") {
      const f = (body.files || [])[0]; if (!f) throw fail(400, "No file");
      data = f.data; type = f.type; name = f.filename;
    } else {
      if (!/^https?:\/\//i.test(body.url || "")) throw fail(400, "Give a web address that starts with http");
      const r = await fetch(body.url, { redirect: "follow" });
      if (!r.ok) throw fail(400, "Could not download that image (" + r.status + ")");
      type = (r.headers.get("content-type") || "").split(";")[0].trim();
      data = Buffer.from(await r.arrayBuffer());
      if (data.length > 4 * 1024 * 1024) throw fail(413, "Image is too big (max 4 MB)");
      name = decodeURIComponent((new URL(body.url).pathname.split("/").pop() || "imported-image"));
      alt = body.altText || null;
    }
    const ext = TYPES[type] || MIME[path.extname(name || "").slice(1).toLowerCase()] && path.extname(name).slice(1).toLowerCase();
    if (!ext) throw fail(415, "Only images (png, jpg, webp, gif, svg, avif) and PDF files can be uploaded");
    const fileName = Date.now() + "-" + U.slugify(path.basename(name || "file", path.extname(name || ""))).slice(0, 50) + "." + (ext === "jpeg" ? "jpg" : ext);
    item = { id: U.newId("m"), url: "/uploads/" + fileName, originalName: name || fileName, altText: alt, size: data.length, mimeType: TYPES[type] ? type : MIME[ext], createdAt: U.now() };
    next.unshift(item);
    files.push({ path: "site/uploads/" + fileName, content: data });
  } else if (method === "PUT" && id) {
    const i = next.findIndex((x) => x.id === id); if (i < 0) throw fail(404, "Not found");
    item = next[i] = { ...next[i], originalName: body.originalName || next[i].originalName, altText: body.altText == null ? next[i].altText : body.altText };
  } else if (method === "DELETE" && id) {
    const it = next.find((x) => x.id === id); if (!it) throw fail(404, "Not found");
    next = next.filter((x) => x.id !== id);
    if (/^\/uploads\//.test(it.url)) files.push({ path: "site" + it.url, content: null });   // older site images are only hidden from the list
  } else throw fail(405, "Not allowed");
  files.push({ path: "cms/media.json", content: J({ media: next }) });
  await ctx.store.commit(files, "Admin: media " + (item ? item.originalName : "delete"));
  return { success: true, media: item, url: item && item.url };
}

// ---------- Settings -> General (maintenance mode)
async function siteSettings(ctx, method, body) {
  const cur = (await readJson(ctx.store, "cms/site.json")) || (await readJson(ctx.store, API + "system/maintenance.json")) || {};
  delete cur.success;
  if (method === "GET") return { success: true, siteConfig: cur };
  if (method !== "PUT") throw fail(405, "Not allowed");
  const next = { ...cur, ...body };
  const maint = (await readJson(ctx.store, API + "system/maintenance.json")) || { success: true };
  ["maintenanceMode", "maintenanceMessage", "maintenanceEta"].forEach((k) => { if (k in next) maint[k] = next[k]; });
  await ctx.store.commit([
    { path: "cms/site.json", content: J(next) },
    { path: API + "system/maintenance.json", content: J(maint) }
  ], "Admin: site settings");
  return { success: true, siteConfig: next, message: "Saved. The website updates in about a minute." };
}

// ---------- SEO (Admin -> SEO)
// GET/PUT /seo          site-wide settings + robots.txt
// GET/PUT /seo/pages    one page (object) or the sitemap table (array of all pages)
async function seo(ctx, method, sub, body) {
  const rb = ctx.store.readBuf;
  const s = await SEO.loadSettings(rb);
  if (sub === "extra") return seoExtra(ctx, method, body, s);
  if (method === "GET") {
    const a = SEO.forAdmin(s);
    return sub === "pages" ? { success: true, pages: a.pages } : { success: true, seo: a.global };
  }
  if (method !== "PUT") throw fail(405, "Not allowed");
  let msg;
  if (sub === "pages") {
    const list = Array.isArray(body) ? body : Array.isArray(body.pages) ? body.pages : [body];
    for (const b of list) {
      const i = s.pages.findIndex((p) => p.path === b.path);
      if (i < 0) throw fail(404, "Unknown page " + b.path);
      const old = s.pages[i], next = SEO.cleanPage(b, old);
      const same = ["title", "description", "keywords", "ogImage", "noIndex", "sitemapInclude", "sitemapPriority", "changeFreq"].every((k) => next[k] === old[k]);
      s.pages[i] = same ? old : next;
    }
    msg = list.length === 1 ? "SEO for " + list[0].path : "sitemap";
  } else {
    s.global = SEO.cleanGlobal(body, s.global);
    msg = "site-wide SEO";
  }
  const items = await SEO.loadItems(rb);
  const r = await SEO.build(rb, s, items, sub === "pages" ? { only: new Set(s.pages.map((p) => p.path)) } : {});
  await ctx.store.commit([{ path: "cms/seo.json", content: JSON.stringify(s, null, 1) }, ...r.files], "Admin: " + msg);
  const a = SEO.forAdmin(s);
  return { success: true, seo: a.global, pages: a.pages, warnings: r.warn, message: "Saved. The website updates in about a minute." };
}

// GET/PUT /seo/extra   the extra tabs of Admin -> SEO (assets/admin-seo-extra.js):
//   { section: "tracking" | "redirects" | "page" | "glossary", ... }
async function seoExtra(ctx, method, body, s) {
  const rb = ctx.store.readBuf;
  const view = async () => {
    const plain = ["/", "/dms", "/executive-intelligence", "/sokrio-radar"];
    const built = await Promise.all(plain.map(async (p) => {
      const b = await rb("site" + (p === "/" ? "" : p) + "/index.html");
      return [p, b ? SEO_MORE.pageFaqs(b.toString("utf8")).length : 0];
    }));
    const inPage = Object.fromEntries(built);
    return {
      success: true,
      tracking: { ga4Id: s.global.ga4Id || "", googleVerification: s.global.googleVerification || "", bingVerification: s.global.bingVerification || "" },
      redirects: s.global.redirects || [],
      pages: s.pages.map((p) => ({ path: p.path, pageName: p.pageName, faqTitle: p.faqTitle || "", videoTitle: p.videoTitle || "", faqs: p.faqs || [], videos: p.videos || [], faqsInPage: inPage[p.path] || 0 })),
      glossary: s.glossary
    };
  };
  if (method === "GET") return view();
  if (method !== "PUT") throw fail(405, "Not allowed");
  let msg, opts;
  if (body.section === "tracking") {
    s.global = SEO_MORE.cleanTracking(body, s.global);
    msg = "analytics and verification"; opts = {};
  } else if (body.section === "redirects") {
    const items = await SEO.loadItems(rb);
    const live = new Set([...s.pages.map((p) => p.path), ...items.posts.map((x) => "/blogs/" + x.slug), ...items.jobs.map((x) => "/careers/" + x.id), ...items.cases.map((x) => "/results/" + x.slug)]);
    s.global = { ...s.global, redirects: SEO_MORE.cleanRedirects(body.redirects, live, SEO.DOMAIN) };
    msg = "redirects"; opts = { only: new Set(), redirects: true };
  } else if (body.section === "page") {
    const i = s.pages.findIndex((p) => p.path === body.path);
    if (i < 0) throw fail(404, "Unknown page " + body.path);
    s.pages[i] = { ...s.pages[i], ...SEO_MORE.cleanExtras(body), updatedAt: U.now() };
    msg = "FAQs and videos on " + body.path; opts = { only: new Set([body.path]) };
  } else if (body.section === "glossary") {
    s.glossary = SEO_MORE.cleanGlossary(body);
    msg = "glossary"; opts = { only: new Set(["/glossary"]) };
  } else throw fail(400, "Unknown section");
  const items = await SEO.loadItems(rb);
  const r = await SEO.build(rb, s, items, opts);
  await ctx.store.commit([{ path: "cms/seo.json", content: JSON.stringify(s, null, 1) }, ...r.files], "Admin: SEO " + msg);
  return { ...(await view()), warnings: r.warn, message: "Saved. The website updates in about a minute." };
}

// page tags + sitemap after a blog post / job / case study is saved
async function seoFiles(ctx, changed, paths) {
  try {
    const rb = ctx.store.readBuf;
    const s = await SEO.loadSettings(rb);
    const all = { ...(await SEO.loadItems(rb)), ...Object.fromEntries(Object.entries(SEO.shown(changed)).filter(([k]) => changed[k])) };
    const live = new Set([...all.posts.map((x) => "/blogs/" + x.slug), ...all.jobs.map((x) => "/careers/" + x.id), ...all.cases.map((x) => "/results/" + x.slug)]);
    const only = new Set(paths);
    // the list pages carry the same items in their HTML; the other posts show this one under "Related"
    if (changed.posts) { only.add("/blogs"); all.posts.slice(0, 12).forEach((x) => only.add("/blogs/" + x.slug)); }
    if (changed.jobs) only.add("/careers");
    const r = await SEO.build(rb, s, all, { only, gone: paths.filter((p) => !live.has(p)) });
    return r.files;
  } catch (e) {
    console.error("SEO update skipped:", e);   // never block a save because of SEO tags
    return [];
  }
}

// ---------- Notices & Banners: the active ones show on the website (assets/notices.js)
async function notices(ctx, method, id, body) {
  const list = await loadList(ctx, "notices", "notices");
  if (method === "GET") {
    if (!id) return { success: true, notices: list };
    const n = list.find((x) => x.id === id); if (!n) throw fail(404, "Notice not found");
    return { success: true, notice: n };
  }
  let next = list.slice(), notice = null;
  const f = () => {
    const title = cut(body.title, 200); if (!title) throw fail(400, "Title is required");
    const end = body.expiresAt ? new Date(body.expiresAt) : null;
    return { title, content: cut(body.content, 10000), type: ["INFO", "WARNING", "URGENT", "FEATURE"].includes(body.type) ? body.type : "INFO",
      isActive: isTrue(body.isActive), expiresAt: end && !isNaN(end) ? end.toISOString() : null, updatedAt: U.now() };
  };
  if (method === "POST" && !id) { notice = { id: U.newId("n"), ...f(), author: { name: ctx.user.name }, createdAt: U.now() }; next.unshift(notice); }
  else if (method === "PUT" && id) { const i = next.findIndex((x) => x.id === id); if (i < 0) throw fail(404, "Notice not found"); notice = next[i] = { ...next[i], ...f() }; }
  else if (method === "DELETE" && id) next = next.filter((x) => x.id !== id);
  else throw fail(405, "Not allowed");
  const pub = next.filter((x) => x.isActive).map(({ id: i, title, content, type, expiresAt, createdAt, updatedAt }) => ({ id: i, title, content, type, expiresAt, createdAt, updatedAt }));
  await ctx.store.commit([
    { path: "cms/notices.json", content: J({ notices: next }) },
    { path: API + "notices.json", content: J({ success: true, notices: pub }) }
  ], "Admin: " + (method === "DELETE" ? "delete" : "save") + " notice");
  return { success: true, notice, message: "Saved. The website updates in about a minute." };
}

// ---------- Inquiries & Leads (Contact page messages, kept in the database)
const byNewest = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
async function inquiries(ctx, method, id, body) {
  if (!ctx.db) throw fail(503, NOT_CONNECTED);
  if (method === "GET" && !id) {
    const st = ctx.q.get("status"), all = (await ctx.db.all("inquiries")).sort(byNewest);
    return { success: true, inquiries: st ? all.filter((x) => x.status === st) : all };
  }
  const it = id && await ctx.db.get("inquiries", id);
  if (!it) throw fail(404, "Inquiry not found");
  if (method === "PATCH" || method === "PUT") {
    if (["NEW", "CONTACTED", "IN_PROGRESS", "CLOSED"].includes(body.status)) it.status = body.status;
    if (body.notes != null) it.notes = cut(body.notes, 5000);
    it.updatedAt = U.now(); it.updatedBy = ctx.user.email;
    await ctx.db.put("inquiries", id, it);
    return { success: true, inquiry: it };
  }
  if (method === "DELETE") { await ctx.db.del("inquiries", id); return { success: true }; }
  throw fail(405, "Not allowed");
}

// ---------- Newsletter: subscribers and campaign drafts (kept in the database)
async function newsletter(ctx, method, what, id, action, body) {
  if (!ctx.db) throw fail(503, NOT_CONNECTED);
  if (what === "subscribers" && method === "GET") return { success: true, subscribers: (await ctx.db.all("subscribers")).sort(byNewest) };
  if (what !== "campaigns") throw fail(404, "Not found");
  if (method === "GET") return { success: true, campaigns: (await ctx.db.all("campaigns")).sort(byNewest) };
  if (action === "send") throw fail(501, "Sending to all subscribers is not connected yet. The draft is saved; copy it into the mailing tool you use.");
  const subject = cut(body.subject, 200); if (!subject) throw fail(400, "Subject is required");
  let c;
  if (method === "POST" && !id) c = { id: U.newId("k"), status: "DRAFT", createdAt: U.now(), createdBy: ctx.user.email };
  else if (method === "PUT" && id) { c = await ctx.db.get("campaigns", id); if (!c) throw fail(404, "Campaign not found"); }
  else throw fail(405, "Not allowed");
  Object.assign(c, { subject, content: cut(body.content, 100000), updatedAt: U.now() });
  await ctx.db.put("campaigns", c.id, c);
  return { success: true, campaign: c };
}

// ---------- Contact page form -> email to Sales, and kept in the database for Inquiries & Leads
const recent = new Map();   // ip -> send times (best effort: each server instance keeps its own)
const cut = (v, n) => String(v == null ? "" : v).replace(/\u0000/g, "").trim().slice(0, n);
const SORRY = "Sorry, your message could not be sent. Please email info@sokrio.com or call +880 1896-270280.";

async function contactForm(env, db, b, ip) {
  const f = {
    name: cut(b.name, 120), email: cut(b.email, 200), phone: cut(b.phone, 40), country: cut(b.country, 80),
    product: cut(b.product, 120), message: cut(b.message, 5000)
  };
  if (!f.name || !f.email || !f.phone) return { status: 400, body: { success: false, message: "Please fill in all required fields." } };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return { status: 400, body: { success: false, message: "Please enter a valid email address." } };
  if (!MAIL.configured(env) && !db) return { status: 503, body: { success: false, message: SORRY } };
  const now = Date.now(), times = (recent.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (times.length >= 5) return { status: 429, body: { success: false, message: "Too many messages. Please try again in a few minutes, or email info@sokrio.com." } };
  times.push(now); recent.set(ip, times);
  const thanks = { success: true, message: "Thank you, " + f.name + "! Our team will get back to you soon." };
  if ((f.message.match(/https?:\/\//gi) || []).length > 3) return { body: thanks };   // link spam: quietly dropped
  let kept = false;
  if (db) {
    const id = U.newId("q");
    kept = await db.put("inquiries", id, { id, ...f, status: "NEW", notes: "", createdAt: U.now() }).then(() => true, (e) => { console.error("Inquiry not kept:", e.message); return false; });
  }
  try {
    if (!MAIL.configured(env)) throw new Error("SMTP_USER / SMTP_PASS are not set");
    await MAIL.send(env, {
      to: MAIL.contactTo(env),
      subject: "New website inquiry: " + f.name + (f.product ? " (" + f.product + ")" : ""),
      replyTo: f.email,
      text: [
        "A new message from the Contact page of the Sokrio website.", "",
        "Name:    " + f.name, "Email:   " + f.email, "Phone:   " + f.phone,
        "Country: " + (f.country || "-"), "Product: " + (f.product || "-"), "",
        "Message:", f.message || "-", "",
        "Received: " + new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (Dhaka time)",
        "Reply to this email to answer " + f.name + " directly."
      ].join("\n")
    });
  } catch (e) {
    console.error("Contact form email failed:", e.message);
    if (!kept) return { status: 502, body: { success: false, message: SORRY } };
  }
  return { body: thanks };
}

// best-effort limit per visitor (same idea as the Contact form): max n sends in 10 minutes
function tooMany(key, n) {
  const now = Date.now(), times = (recent.get(key) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (times.length >= n) return true;
  times.push(now); recent.set(key, times); return false;
}
const dhakaTime = () => new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (Dhaka time)";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Newsletter box in the footer: the address is emailed to MAIL_TO and kept in the database
async function newsletterForm(env, db, b, ip) {
  const email = cut(b.email, 200);
  if (!EMAIL_RE.test(email)) return { status: 400, body: { success: false, message: "Please enter a valid email address." } };
  if (!MAIL.configured(env) && !db) return { status: 503, body: { success: false, message: SORRY } };
  if (tooMany("nl " + ip, 5)) return { status: 429, body: { success: false, message: "Too many tries. Please try again in a few minutes." } };
  let kept = false;
  if (db) {
    const key = email.toLowerCase();
    try {
      if (!(await db.get("subscribers", key))) await db.put("subscribers", key, { id: U.newId("s"), email: key, status: "SUBSCRIBED", createdAt: U.now() });
      kept = true;
    } catch (e) { console.error("Subscriber not kept:", e.message); }
  }
  try {
    if (!MAIL.configured(env)) throw new Error("SMTP_USER / SMTP_PASS are not set");
    await MAIL.send(env, {
      subject: "New newsletter subscriber: " + email, replyTo: email,
      text: ["Someone joined the Sokrio newsletter from the website.", "", "Email: " + email, "", "Received: " + dhakaTime(),
        "Add this address to the newsletter list you use."].join("\n")
    });
  } catch (e) {
    console.error("Newsletter email failed:", e.message);
    if (!kept) return { status: 502, body: { success: false, message: SORRY } };
  }
  return { body: { success: true, message: "Thank you for subscribing!" } };
}

// "Apply for this position" on a job page: the application and the CV are emailed to HR
// (_cms/mail.js). They are not saved on the website, only counted per job.
const CV_TYPES = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
const JOBS_SORRY = "Sorry, your application could not be sent. Please email your CV to info@sokrio.com.";
async function jobApplication(env, db, form, ip) {
  const v = form.fields || {};
  const f = { jobId: cut(v.jobId, 120), job: cut(v.jobTitle, 200), name: cut(v.name, 120), email: cut(v.email, 200), phone: cut(v.phone, 40), cover: cut(v.coverLetter, 8000) };
  if (!f.name || !f.email || !f.phone) return { status: 400, body: { success: false, message: "Please fill in your name, email and phone." } };
  if (!EMAIL_RE.test(f.email)) return { status: 400, body: { success: false, message: "Please enter a valid email address." } };
  const file = (form.files || [])[0];
  let att = null;
  if (file && file.data && file.data.length) {
    const ext = path.extname(file.filename || "").slice(1).toLowerCase();
    if (!CV_TYPES[ext]) return { status: 400, body: { success: false, message: "Please upload a .pdf, .doc, or .docx file." } };
    if (file.data.length > 4 * 1024 * 1024) return { status: 413, body: { success: false, message: "Your CV file is too big (max 4 MB). Please upload a smaller file." } };
    att = { filename: path.basename(file.filename).replace(/[^\w.\- ()]/g, "_"), type: CV_TYPES[ext], data: file.data };
  }
  if (!MAIL.configured(env)) return { status: 503, body: { success: false, message: JOBS_SORRY } };
  if (tooMany("job " + ip, 5)) return { status: 429, body: { success: false, message: "Too many applications. Please try again in a few minutes." } };
  const job = f.job || f.jobId || "a job";
  try {
    await MAIL.send(env, {
      to: MAIL.jobsTo(env),
      subject: "Job application: " + job + " - " + f.name, replyTo: f.email,
      attachments: att ? [att] : [],
      text: [
        "A new job application from the Careers page of the Sokrio website.", "",
        "Position: " + job, f.jobId ? "Job page: " + SEO.DOMAIN + "/careers/" + f.jobId : null, "",
        "Name:  " + f.name, "Email: " + f.email, "Phone: " + f.phone, "",
        "Cover letter:", f.cover || "-", "",
        att ? "CV: attached (" + att.filename + ")" : "CV: not uploaded",
        "Received: " + dhakaTime(),
        "Reply to this email to answer " + f.name + " directly."
      ].filter((x) => x != null).join("\n")
    });
  } catch (e) {
    console.error("Job application email failed:", e.message);
    return { status: 502, body: { success: false, message: JOBS_SORRY } };
  }
  if (db && f.jobId) await db.count("applied", f.jobId).catch(() => {});
  return { body: { success: true, message: "Thank you, " + f.name + "! Your application has been received." } };
}
