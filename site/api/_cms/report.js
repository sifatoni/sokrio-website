// The monthly SEO report: made by itself on the 1st of every month for the month before, emailed, and kept for Admin -> SEO Report.
//   Vercel calls /api/cms/v1/cron/seo-report four times a day (vercel.json, free plan: each time once a day).
//     1st, about 8 am in Bangladesh   the report is made and emailed. If Google does not answer, it tries again at 11 am, 2 pm and 5 pm,
//                                     and on the next days (until the 10th).
//     from the 5th                    the same month is read once more, because Google keeps correcting the last days. The admin then shows
//                                     the final numbers and what changed. No second email.
//   GET  /seo-report                  the saved months
//   GET  /seo-report/2026-12          one month (a month that is not finished is made on the spot, "so far")
//   POST /seo-report/2026-12/send     Master Admin: email it now
// Where the numbers come from: Google Search Console (Google searches, index), Google Analytics (visits, contact forms), the website itself
// (every page is opened and read). How they are checked: see checks() below; every check is printed in the report.
// Changes are per day ("Average per day"), so a month of 30 days is fairly compared with one of 31, or with one that was not counted from day 1.
"use strict";
const GA = require("./analytics"), MAIL = require("./mail");
const { MASTER } = require("./access");
const { NOT_CONNECTED } = require("./db");
const { email } = require("./report-mail");

const FIRST = "2026-12";                       // the first month that is reported
const TABLE = "seo-reports", PREVIEW = "seo-report-preview";
const DAY = 864e5, BUDGET = 35000;             // the function may run 60 seconds: index and website checks stop after this many ms
const fail = (status, message) => Object.assign(new Error(message), { status });

// ---------- days and months ("2026-12-31", "2026-12")
const iso = (t) => new Date(t).toISOString().slice(0, 10), time = (d) => Date.parse(d + "T00:00:00Z"), add = (d, n) => iso(time(d) + n * DAY);
const days = (a, b) => (a && b && a <= b ? Math.round((time(b) - time(a)) / DAY) + 1 : 0);
const shift = (m, n) => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo - 1 + n, 1)).toISOString().slice(0, 7); };
const first = (m) => m + "-01", last = (m) => add(first(shift(m, 1)), -1);
const min = (a, b) => (a < b ? a : b), max = (a, b) => (a > b ? a : b);
const todayIn = (timeZone, at) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at || new Date());
const DHAKA = "Asia/Dhaka";
const hourIn = (at) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: DHAKA, hour: "2-digit", hourCycle: "h23" }).format(at));
const monthName = (m) => new Date(first(m) + "T00:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const dayName = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const n0 = (x) => Math.round(x || 0).toLocaleString("en-GB"), many = (n, one, more) => n0(n) + " " + (n === 1 ? one : more);

// a few at a time, and nothing new after the deadline
async function pool(list, size, until, work) {
  const out = Array(list.length).fill(null); let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < list.length && Date.now() < until) { const k = i++; out[k] = await work(list[k]).catch(() => null); } }));
  return out;
}
// the change in percent of the average per day; null when there is too little to compare with
function change(now, nowDays, before, beforeDays) {
  if (!nowDays || beforeDays < 7 || !before) return null;
  return Math.round(((now / nowDays) / (before / beforeDays) - 1) * 100);
}

// ---------- 1. Google Search Console: how often sokrio.com was shown and clicked in Google
const pathOf = (u) => { try { return new URL(u).pathname.replace(/(.)\/$/, "$1"); } catch (e) { return u; } };
const BRAND = /sokr[iy]o|সক্রিও|সোক্রিও/i;
async function searchPart(k, month, titles) {
  const mine = ((await GA.askSearch(k, "")).siteEntry || []).filter((x) => x.permissionLevel !== "siteUnverifiedUser").map((x) => x.siteUrl);
  const site = GA.OURS.find((x) => mine.includes(x));
  if (!site) throw new GA.NotReady("search-access", "The admin may not read Search Console yet. Open Admin -> Analytics and press Connect.");
  const ask = (body) => GA.askSearch(k, "/" + encodeURIComponent(site) + "/searchAnalytics/query", { dataState: "all", ...body });
  const start = first(month), end = last(month), prev = shift(month, -1), today = todayIn("America/Los_Angeles");   // Google counts these days in Pacific time
  const r = await ask({ startDate: first(shift(month, -6)), endDate: min(end, today), dimensions: ["date"], rowLimit: 1000 });
  const list = (r.rows || []).map((x) => ({ day: x.keys[0], clicks: x.clicks, seen: x.impressions, place: x.position })).sort((a, b) => a.day.localeCompare(b.day));
  // Google itself says from which day on its numbers may still change; that day and later ones are left out
  const open = r.metadata && (r.metadata.first_incomplete_date || r.metadata.firstIncompleteDate);
  const settled = days(end, today) > 4;        // more than three days after the end of the month
  const to = open ? min(end, add(open, -1)) : settled ? end : min(end, add(today, -3));
  const sum = (a, b) => {
    const l = list.filter((x) => x.day >= a && x.day <= b), seen = l.reduce((s, x) => s + x.seen, 0);
    return { seen, clicks: l.reduce((s, x) => s + x.clicks, 0), place: seen ? l.reduce((s, x) => s + x.place * x.seen, 0) / seen : 0 };
  };
  const began = list.length ? list[0].day : null, from = began ? max(start, began) : start;
  const beforeFrom = began ? max(first(prev), began) : first(prev), beforeDays = began ? days(beforeFrom, last(prev)) : 0;
  const now = { ...sum(start, to), days: days(from, to) }, before = { ...sum(first(prev), last(prev)), days: beforeDays };
  const range = { startDate: start, endDate: max(start, to) }, old = { startDate: first(prev), endDate: last(prev) }, none = Promise.resolve({ rows: [] });
  const [total, w, wOld, p, pOld, dev, land] = to < start ? Array(7).fill({ rows: [] }) : await Promise.all([
    ask(range), ask({ ...range, dimensions: ["query"], rowLimit: 5000 }), beforeDays ? ask({ ...old, dimensions: ["query"], rowLimit: 5000 }) : none,
    ask({ ...range, dimensions: ["page"], rowLimit: 500 }), beforeDays ? ask({ ...old, dimensions: ["page"], rowLimit: 500 }) : none,
    ask({ ...range, dimensions: ["device"] }), ask({ ...range, dimensions: ["country"], rowLimit: 5 })
  ]);
  const row = (x) => ({ clicks: x.clicks, seen: x.impressions, place: x.position }), sort = (l) => l.sort((a, b) => b.clicks - a.clicks || b.seen - a.seen);
  const was = new Map((wOld.rows || []).map((x) => [x.keys[0], row(x)]));
  const words = sort((w.rows || []).map((x) => ({ name: x.keys[0], ...row(x), was: was.has(x.keys[0]) ? was.get(x.keys[0]).place : null })));
  const pwas = new Map();
  const byPath = (rows, map) => { for (const x of rows || []) { const path = pathOf(x.keys[0]), y = map.get(path), z = row(x); if (y) { const seen = y.seen + z.seen; y.place = seen ? (y.place * y.seen + z.place * z.seen) / seen : 0; y.seen = seen; y.clicks += z.clicks; } else map.set(path, { path, ...z }); } return map; };
  byPath(pOld.rows, pwas);
  const pages = sort([...byPath(p.rows, new Map()).values()].map((x) => ({ ...x, name: GA.pageName(x.path, titles), wasClicks: beforeDays >= 7 ? (pwas.get(x.path) || { clicks: 0 }).clicks : null })));
  // moved = shown often enough in both months for the place to mean something
  const moved = words.filter((x) => x.was != null && x.seen >= 10 && was.get(x.name).seen >= 10 && Math.abs(x.was - x.place) >= 2 && Math.min(x.was, x.place) <= 50).map((x) => ({ ...x, by: x.was - x.place }));
  const brand = words.filter((x) => BRAND.test(x.name)).reduce((s, x) => s + x.clicks, 0), known = words.reduce((s, x) => s + x.clicks, 0);
  const history = [];
  for (let i = 5; i >= 0; i--) { const m = shift(month, -i), s = sum(first(m), min(last(m), to)); if (began && last(m) >= began) history.push({ month: m, clicks: s.clicks, seen: s.seen, days: days(max(first(m), began), min(last(m), to)) }); }
  const t = (total.rows || [])[0];
  return {
    site, from, to, complete: to === end, now, before: beforeDays ? before : null, total: t ? row(t) : { clicks: 0, seen: 0, place: 0 }, history,
    change: { clicks: change(now.clicks, now.days, before.clicks, beforeDays), seen: change(now.seen, now.days, before.seen, beforeDays) },
    words: words.slice(0, 15), wordCount: words.length, newWords: beforeDays >= 7 ? words.filter((x) => x.was == null && x.seen >= 5).length : null,
    brand: { brand, other: known - brand, hidden: Math.max(0, now.clicks - known) },
    up: moved.filter((x) => x.by > 0).sort((a, b) => b.by - a.by).slice(0, 5), down: moved.filter((x) => x.by < 0).sort((a, b) => a.by - b.by).slice(0, 5),
    near: words.filter((x) => x.place > 4 && x.place <= 20 && x.seen >= 10 && !BRAND.test(x.name)).sort((a, b) => b.seen - a.seen).slice(0, 5),
    // on the first page of Google and shown often, but hardly anybody clicks: the title and description do not invite
    ignored: pages.filter((x) => x.place <= 10 && x.seen >= 100 && x.clicks / x.seen < 0.01).slice(0, 3),
    pages: pages.slice(0, 10), devices: (dev.rows || []).map((x) => ({ name: { MOBILE: "Phone", DESKTOP: "Computer", TABLET: "Tablet" }[x.keys[0]] || x.keys[0], ...row(x) })),
    countries: (land.rows || []).length
  };
}

// ---------- 2. Google Analytics: what the visitors from Google did on the website
const is = (fieldName, value) => ({ filter: { fieldName, stringFilter: { value } } }), both = (...expressions) => ({ andGroup: { expressions } });
const ORGANIC = is("sessionDefaultChannelGroup", "Organic Search"), LEAD = is("eventName", "generate_lead");
async function visitPart(env, k, month, titles) {
  const { D, M, rows, totals } = GA, zone = DHAKA, today = todayIn(zone), start = first(month), to = min(last(month), add(today, -1)), prev = shift(month, -1);
  const run = (request) => GA.ask(env, k, "runReport", request), batch = (...requests) => GA.ask(env, k, "batchRunReports", { requests }).then((d) => d.reports || []);
  const begin = rows(await run({ dateRanges: [{ startDate: "2020-01-01", endDate: "today" }], dimensions: D("date"), metrics: M("sessions"), orderBys: [{ dimension: { dimensionName: "date" } }], limit: 1 }))[0];
  const began = begin ? begin.d[0].replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3") : null;
  if (to < start || !began || began > to) return { from: start, to, complete: false, began, days: 0, empty: true };
  const now = [{ startDate: start, endDate: to }], old = [{ startDate: first(prev), endDate: last(prev) }], six = [{ startDate: first(shift(month, -5)), endDate: to }];
  const S = M("sessions", "activeUsers", "screenPageViews", "engagementRate", "averageSessionDuration"), E = M("eventCount"), byDay = { orderBys: [{ dimension: { dimensionName: "date" } }], limit: 100 };
  const desc = (m, limit) => ({ orderBys: [{ metric: { metricName: m }, desc: true }], limit });
  const [a, b, c] = await Promise.all([
    batch({ dateRanges: now, metrics: S }, { dateRanges: old, metrics: S }, { dateRanges: now, metrics: S, dimensionFilter: ORGANIC }, { dateRanges: old, metrics: S, dimensionFilter: ORGANIC },
      { dateRanges: now, dimensions: D("date"), metrics: M("screenPageViews"), ...byDay }),
    batch({ dateRanges: now, metrics: E, dimensionFilter: LEAD }, { dateRanges: old, metrics: E, dimensionFilter: LEAD }, { dateRanges: now, metrics: E, dimensionFilter: both(LEAD, ORGANIC) }, { dateRanges: old, metrics: E, dimensionFilter: both(LEAD, ORGANIC) },
      { dateRanges: now, dimensions: D("sessionDefaultChannelGroup"), metrics: M("sessions"), ...desc("sessions", 30) }),
    batch({ dateRanges: now, dimensions: D("landingPage"), metrics: M("sessions", "engagementRate"), dimensionFilter: ORGANIC, ...desc("sessions", 25) },
      { dateRanges: six, dimensions: D("yearMonth"), metrics: M("sessions"), dimensionFilter: ORGANIC, limit: 12 },
      { dateRanges: now, dimensions: D("sessionSource"), metrics: M("sessions"), dimensionFilter: is("sessionDefaultChannelGroup", "AI Assistant"), ...desc("sessions", 5) })
  ]);
  const sum = (r, leads) => { const [visits, users, views, engaged, seconds] = totals(r, 5); return { visits, users, views, engaged, seconds: Math.round(seconds), leads: totals(leads, 1)[0] }; };
  const nowDays = days(max(start, began), to), oldDays = began <= last(prev) ? days(max(first(prev), began), last(prev)) : 0;
  const all = sum(a[0], b[0]), allOld = sum(a[1], b[1]), organic = sum(a[2], b[2]), organicOld = sum(a[3], b[3]);
  const landing = new Map();
  for (const x of rows(c[0])) { const path = pathOf("https://x" + (x.d[0].startsWith("/") ? x.d[0] : "/")), y = landing.get(path); if (!x.d[0].startsWith("/")) continue; if (y) y.value += x.m[0]; else landing.set(path, { path, name: GA.pageName(path, titles), value: x.m[0] }); }
  const per = new Map(rows(c[1]).map((x) => [x.d[0], x.m[0]])), history = [];
  for (let i = 5; i >= 0; i--) { const m = shift(month, -i); if (last(m) >= began) history.push({ month: m, value: per.get(m.replace("-", "")) || 0, days: days(max(first(m), began), min(last(m), to)) }); }
  const d = (key, x, y) => change(x[key], nowDays, y[key], oldDays);
  return {
    from: max(start, began), to, complete: to === last(month), began, days: nowDays, beforeDays: oldDays, zone: ((a[0] || {}).metadata || {}).timeZone || zone,
    all, organic, change: { visits: d("visits", all, allOld), organic: d("visits", organic, organicOld), leads: d("leads", all, allOld), organicLeads: d("leads", organic, organicOld) },
    before: oldDays ? { all: allOld, organic: organicOld } : null,
    viewsByDay: rows(a[4]).reduce((s, x) => s + x.m[0], 0), channelSum: rows(b[4]).reduce((s, x) => s + x.m[0], 0),
    ai: rows(c[2]).reduce((s, x) => s + x.m[0], 0), landing: [...landing.values()].sort((x, y) => y.value - x.value).slice(0, 8), history
  };
}
// visits Analytics counted from Google on the days that Search Console has too (for the comparison in checks())
async function sameDays(env, k, from, to) {
  if (!days(from, to)) return null;
  return { from, to, days: days(from, to), visits: GA.totals(await GA.ask(env, k, "runReport", { dateRanges: [{ startDate: from, endDate: to }], metrics: GA.M("sessions"), dimensionFilter: both(ORGANIC, is("sessionSource", "google")) }), 1)[0] };
}

// ---------- 3. Is every page in Google? Asked page by page (URL Inspection, free, 2,000 a day)
const REASON = [
  [/unknown to google/i, "Google has not found this page yet"], [/^discovered/i, "Google knows the page but has not read it yet"], [/^crawled/i, "Google read the page but has not added it yet"],
  [/noindex/i, "The page tells Google to stay out (noindex)"], [/robots/i, "robots.txt keeps Google out"], [/not found|404/i, "Google got \"page not found\""], [/redirect/i, "The address sends visitors on to another one"],
  [/duplicate|canonical/i, "Google shows another address for the same text"], [/server error|5xx/i, "The website did not answer Google"]
];
async function indexPart(k, site, urls, titles, until) {
  const token = await GA.accessToken(k, GA.GSC_SCOPE);
  const got = await pool(urls, 8, until, async (url) => {
    const r = await fetch("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", { method: "POST", signal: AbortSignal.timeout(12000), headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ inspectionUrl: url, siteUrl: site, languageCode: "en-GB" }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { console.error("URL inspection", r.status, d.error && d.error.message); return null; }
    return (d.inspectionResult || {}).indexStatusResult || null;
  });
  const missing = []; let inside = 0, asked = 0;
  urls.forEach((url, i) => {
    const x = got[i]; if (!x || !x.verdict || x.verdict === "VERDICT_UNSPECIFIED") return;
    asked++;
    if (x.verdict === "PASS") { inside++; return; }
    const state = String(x.coverageState || ""), path = pathOf(url);
    missing.push({ path, name: GA.pageName(path, titles), why: (REASON.find((y) => y[0].test(state)) || [0, state || "Not in Google"])[1], read: x.lastCrawlTime ? x.lastCrawlTime.slice(0, 10) : null });
  });
  if (urls.length && !asked) throw new Error("Google did not answer about the pages");
  return { total: urls.length, asked, inside, missing };
}

// ---------- 4. The website itself: every page of the sitemap and every address linked on it is opened
const text = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
const tag = (html, re, attr) => { const t = (re.exec(html) || [""])[0]; return text((new RegExp(attr + "\\s*=\\s*\"([^\"]*)\"", "i").exec(t) || [0, ""])[1]); };
async function sitePart(domain, urls, titles, until) {
  const open = async (url) => {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(12000), headers: { "User-Agent": "SokrioWebsiteReport/1.0" } });
    if ((r.status === 403 || r.status === 429) || r.headers.get("x-vercel-mitigated")) return null;   // the host's own guard, not a fault of the page
    return { status: r.status, url: r.url, html: /html/.test(r.headers.get("content-type") || "") ? await r.text() : "", robots: r.headers.get("x-robots-tag") || "" };
  };
  const got = await pool(urls, 4, until, open), faults = [], hints = [], links = new Map(), seen = new Map(); let opened = 0;
  urls.forEach((url, i) => {
    const x = got[i]; if (!x) return;
    opened++;
    const path = pathOf(url), name = GA.pageName(path, titles), bad = (what, small) => (small ? hints : faults).push({ path, name, what });
    if (x.status >= 400) return bad("The page does not open (error " + x.status + ")");
    const head = x.html.split(/<body/i)[0], title = text((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(x.html) || [0, ""])[1]), about = tag(x.html, /<meta[^>]+name="description"[^>]*>/i, "content"), canonical = tag(x.html, /<link[^>]+rel="canonical"[^>]*>/i, "href");
    if (/noindex/i.test(tag(head, /<meta[^>]+name="robots"[^>]*>/i, "content") + x.robots)) bad("The page is in the sitemap but tells Google to stay out");
    if (canonical && pathOf(canonical) !== path) bad("The page names another address as its main one");
    if (!title) bad("The page has no title"); else if (seen.has(title)) bad("Same title as \"" + seen.get(title) + "\"", true); else seen.set(title, name);
    if (!about) bad("The page has no description");
    const h1 = (x.html.match(/<h1[\s>]/gi) || []).length; if (h1 !== 1) bad(h1 ? "The page has " + h1 + " main headings (H1) instead of one" : "The page has no main heading (H1)", h1 > 1);
    if (title.length > 70) bad("The title is long (" + title.length + " letters), Google will cut it", true);
    for (const m of x.html.matchAll(/<a\b[^>]*\shref="([^"#?]+)/gi)) { let u; try { u = new URL(m[1].replace(/&amp;/g, "&"), url); } catch (e) { continue; } if (u.origin === domain && !/^\/(admin|api|_next)(\/|$)/.test(u.pathname)) { const p = u.pathname.replace(/(.)\/$/, "$1"); if (!links.has(p)) links.set(p, name); } }
  });
  const known = new Set(urls.map(pathOf)), more = [...links.keys()].filter((p) => !known.has(p)).slice(0, 60), checked = await pool(more, 4, until, (p) => open(domain + p));
  more.forEach((p, i) => { if (checked[i] && checked[i].status >= 400) faults.push({ path: p, name: p, what: "Broken link on the page \"" + links.get(p) + "\" (error " + checked[i].status + ")" }); });
  if (urls.length && !opened) throw new Error("The website could not be opened from the report");
  return { total: urls.length, opened, links: [...links.keys()].filter((p) => known.has(p)).length + checked.filter(Boolean).length, faults, hints };
}

// ---------- putting it together
async function part(work) {
  for (let i = 0; ; i++) {
    try { return { ok: true, data: await work() }; } catch (e) {
      if (!(e instanceof GA.NotReady) && i < 1 && e.status !== 429) { await new Promise((r) => setTimeout(r, 1500)); continue; }
      console.error("SEO report:", e.message); return { ok: false, why: e.message };
    }
  }
}
async function build(env, db, load, month) {
  const t0 = Date.now(), until = t0 + BUDGET, web = await load(), at = new Date().toISOString();
  let k = null, why = null; try { k = GA.readKey(env); } catch (e) { why = e.message; }
  const google = (work) => (k ? part(work) : Promise.resolve({ ok: false, why }));
  const [search, visits, site, forms] = await Promise.all([
    google(() => searchPart(k, month, web.titles)), google(() => visitPart(env, k, month, web.titles)), part(() => sitePart(web.domain, web.urls, web.titles, until)),
    db ? db.all("inquiries").then((l) => l.filter((x) => x.createdAt && todayIn(DHAKA, new Date(x.createdAt)).slice(0, 7) === month).map((x) => todayIn(DHAKA, new Date(x.createdAt)))).catch(() => null) : null
  ]);
  const s = search.data, v = visits.data;
  const [index, same] = await Promise.all([
    s ? part(() => indexPart(k, s.site, web.urls, web.titles, until)) : { ok: false, why: search.why },
    s && v && !v.empty ? sameDays(env, k, max(s.from, v.from), min(s.to, v.to)).catch(() => null) : null
  ]);
  const today = todayIn(DHAKA), out = {
    month, name: monthName(month), prev: monthName(shift(month, -1)).split(" ")[0], at, soFar: today <= last(month), search, visits, index, site,
    posts: web.posts.filter((x) => x.at && todayIn(DHAKA, new Date(x.at)).slice(0, 7) === month).map((x) => ({ title: x.title, path: x.path, day: todayIn(DHAKA, new Date(x.at)) })).sort((x, y) => x.day.localeCompare(y.day))
  };
  if (s && same) { const l = await dayClicks(k, s.site, same).catch(() => null); if (l != null) same.clicks = l; }
  out.checks = checks(out, same, forms); out.say = say(out); out.todo = todo(out);
  return out;
}
async function dayClicks(k, site, r) {
  const d = await GA.askSearch(k, "/" + encodeURIComponent(site) + "/searchAnalytics/query", { dataState: "all", startDate: r.from, endDate: r.to });
  return d.rows && d.rows[0] ? d.rows[0].clicks : 0;
}

// ---------- the numbers are checked against each other. state: ok | note (fine, but good to know) | bad (do not trust this part)
function checks(r, same, forms) {
  const out = [], put = (name, state, line) => out.push({ name, state, text: line }), near = (a, b, share) => Math.abs(a - b) <= Math.max(1, Math.max(a, b) * share);
  const s = r.search.data, v = r.visits.data && !r.visits.data.empty ? r.visits.data : null;
  if (!s) put("Google Search Console", "bad", "Could not be read: " + r.search.why);
  else {
    put("Days counted (Google Search)", s.complete ? "ok" : "note", !s.now.days ? "Google has not released any day of this month yet." : s.complete ? "All days up to " + dayName(s.to) + " are final." : "Counted up to " + dayName(s.to) + ". Google releases the last days two to three days late" + (r.soFar ? "." : ", so the numbers are read again on the 5th."));
    if (s.now.days) put("Clicks and views in Google", near(s.now.clicks, s.total.clicks, 0.01) && near(s.now.seen, s.total.seen, 0.01) ? "ok" : "bad", "All days added up: " + many(s.now.clicks, "click", "clicks") + ", " + many(s.now.seen, "view", "views") + ". Google's own total: " + n0(s.total.clicks) + " and " + n0(s.total.seen) + ".");
  }
  if (!r.visits.ok) put("Google Analytics", "bad", "Could not be read: " + r.visits.why);
  else if (!v) put("Google Analytics", "note", "Nothing was counted in this month.");
  else {
    if (v.began > first(r.month)) put("Days counted (Google Analytics)", "note", "Google Analytics has been counting since " + dayName(v.began) + ", so this month has only " + many(v.days, "day", "days") + " of visits.");
    put("Page views in Analytics", near(v.all.views, v.viewsByDay, 0.01) ? "ok" : "bad", "All days added up: " + n0(v.viewsByDay) + ". Google's own total: " + n0(v.all.views) + ".");
    put("Visits by source", near(v.all.visits, v.channelSum, 0.02) ? "ok" : "bad", "All sources added up: " + n0(v.channelSum) + ". Total visits: " + n0(v.all.visits) + ".");
    if (forms) {
      const own = forms.filter((d) => d >= v.from && d <= v.to).length, more = v.all.leads - own;
      put("Contact forms", more > 0 ? "note" : "ok", "Analytics counted " + n0(v.all.leads) + ", our own Inquiries list has " + n0(own) + " for the same days." + (more > 0 ? " Deleted inquiries and tests can explain the difference." : own > v.all.leads ? " Visitors who block Analytics are only in our list, so that number is the right one." : ""));
    }
  }
  if (s && v && same && same.clicks != null) {
    const a = same.clicks, b = same.visits, span = dayName(same.from) + " to " + dayName(same.to), line = span + ": " + many(a, "click", "clicks") + " in Search Console, " + many(b, "visit", "visits") + " from Google in Analytics.";
    if (a + b < 20) put("Two Google sources side by side", "note", line + " Too few to compare.");
    else put("Two Google sources side by side", b >= a * 0.5 && b <= a * 2 ? "ok" : "note", line + (b >= a * 0.5 && b <= a * 2 ? " Close enough: the two count in different ways." : " That is further apart than usual. People who refuse cookies are missing in Analytics; if it stays like this, the tracking needs a look."));
  }
  if (r.index.ok) put("Pages in Google", r.index.data.asked === r.index.data.total ? "ok" : "note", "Google was asked about " + (r.index.data.asked === r.index.data.total ? "all " + r.index.data.total : r.index.data.asked + " of the " + r.index.data.total) + " pages of the sitemap, one by one.");
  else put("Pages in Google", "bad", "Could not be read: " + r.index.why);
  if (r.site.ok) put("Website check", r.site.data.opened === r.site.data.total ? "ok" : "note", (r.site.data.opened === r.site.data.total ? "All " + r.site.data.total : r.site.data.opened + " of " + r.site.data.total) + " pages were really opened, and " + r.site.data.links + " addresses linked on them.");
  else put("Website check", "bad", "Could not be done: " + r.site.why);
  return out;
}

// ---------- in plain words
const pc = (x) => (x > 0 ? x + "% more" : x < 0 ? -x + "% less" : "the same");
function say(r) {
  const s = r.search.data, v = r.visits.data && !r.visits.data.empty ? r.visits.data : null, out = [], prev = r.prev;
  if (s && s.now.days) {
    const c = s.change.clicks;
    out.push("Google showed sokrio.com " + many(s.now.seen, "time", "times") + ", which brought " + many(s.now.clicks, "click", "clicks") + (c == null ? "." : ": " + (c === 0 ? "as many per day as in " + prev : pc(c) + " per day than in " + prev) + "."));
    if (s.brand.other + s.brand.brand >= 5) out.push(n0(s.brand.other) + " of the clicks with a known word came from people who did not type our name. They are new to Sokrio.");
  }
  if (v) {
    out.push(many(v.organic.visits, "visit", "visits") + " came from search engines, " + (v.all.visits ? Math.round(v.organic.visits / v.all.visits * 100) : 0) + "% of all visits" + (v.organic.leads ? ", and brought " + many(v.organic.leads, "contact form", "contact forms") : "") + ".");
    if (v.ai >= 5) out.push(many(v.ai, "visit", "visits") + " came from AI assistants such as ChatGPT.");
  }
  if (r.index.ok) { const i = r.index.data; out.push(i.missing.length ? i.inside + " of " + i.asked + " pages are in Google. " + many(i.missing.length, "page is", "pages are") + " not there yet." : "All " + i.asked + " pages we asked about are in Google."); }
  if (r.site.ok) out.push(r.site.data.faults.length ? many(r.site.data.faults.length, "fault was", "faults were") + " found on the website." : "No faults were found on the website.");
  return out;
}
function todo(r) {
  const s = r.search.data, out = [], put = (title, why) => out.push({ title, text: why });
  if (r.site.ok && r.site.data.faults.length) { const f = r.site.data.faults; put("Repair " + many(f.length, "fault", "faults") + " on the website", f.slice(0, 3).map((x) => x.name + ": " + x.what).join(". ") + "."); }
  if (r.index.ok && r.index.data.missing.length) { const m = r.index.data.missing; put("Ask Google to add " + many(m.length, "page", "pages"), "In Search Console, paste the address at the top and press Request indexing: " + m.slice(0, 5).map((x) => x.path).join(", ") + (m.length > 5 ? " and " + (m.length - 5) + " more" : "") + "."); }
  if (s) {
    for (const x of s.near.slice(0, 2)) put("Move \"" + x.name + "\" up", "Shown " + many(x.seen, "time", "times") + ", but at place " + x.place.toFixed(1) + ". A clearer section or an article about it can bring it to the top, where most clicks happen.");
    if (s.ignored[0]) { const x = s.ignored[0]; put("Write a more inviting title for " + x.name, "Shown " + n0(x.seen) + " times on Google's first page, but " + (x.clicks ? "clicked only " + many(x.clicks, "time", "times") : "never clicked") + ". Change the title and description in Admin → SEO."); }
    const fell = s.down.find((x) => !s.near.slice(0, 2).some((y) => y.name === x.name)); if (fell) { const x = fell; put("Look at \"" + x.name + "\"", "It went down from place " + x.was.toFixed(1) + " to " + x.place.toFixed(1) + ". Bring the page about it up to date."); }
  }
  if (!r.posts.length && !r.soFar) put("Publish a new article", "No blog post was published in this month. One good article a month gives Google a reason to come back.");
  return out.slice(0, 5);
}

// ---------- sending
const usable = (r) => (r.search.ok ? 1 : 0) + (r.visits.ok ? 1 : 0);
async function mailIt(env, r) {
  if (!MAIL.configured(env)) throw fail(503, "Email is not set up (SMTP_USER / SMTP_PASS in Vercel).");
  await MAIL.send(env, { to: MAIL.seoTo(env), ...email(r) });
}
const key = (r) => ({ clicks: r.search.data ? r.search.data.now.clicks : null, seen: r.search.data ? r.search.data.now.seen : null, visits: r.visits.data && r.visits.data.organic ? r.visits.data.organic.visits : null });
const keepIt = (db, r) => db.put(TABLE, r.month, r).catch(() => db.put(TABLE, r.month, r));

/** called by Vercel; `clock` is for tests */
async function cron(env, db, load, clock) {
  if (!db) return { ok: false, did: "no database" };
  const at = clock || new Date(), today = todayIn(DHAKA, at), month = shift(today.slice(0, 7), -1), day = Number(today.slice(8));
  if (month < FIRST || day > 10) return { ok: true, did: "nothing due" };
  const saved = await db.get(TABLE, month), again = saved && saved.sentAt;
  if (again && (saved.finalAt || day < 5)) return { ok: true, did: "nothing due" };
  if (!(await db.lock("seo-report", 300))) return { ok: true, did: "already running" };
  try {
    const r = await build(env, db, load, month);
    if (again) {
      if (usable(r) < usable(saved)) return { ok: false, did: "Google did not answer, will try again" };
      const was = saved.mailed || key(saved), is = key(r), l = [["clicks", "clicks"], ["seen", "views in Google"], ["visits", "visits from search"]].filter(([x]) => was[x] != null && is[x] != null && was[x] !== is[x]).map(([x, name]) => name + " " + n0(was[x]) + " → " + n0(is[x]));
      r.checks.unshift({ name: "Read again on " + dayName(today), state: "ok", text: l.length ? "Changed since the email: " + l.join(", ") + "." : "Nothing changed since the email." });
      await keepIt(db, { ...r, sentAt: saved.sentAt, sentTo: saved.sentTo, mailed: was, finalAt: at.toISOString() });
      return { ok: true, did: "final numbers saved" };
    }
    // a part of Google is missing: wait for the next try, but not longer than the afternoon of the 1st (and if nothing at all came, until the 3rd)
    const got = usable(r), late = day > 1 || hourIn(at) >= 17;
    if (got < 2 && !(got ? late : day >= 3)) return { ok: false, did: "Google did not answer, will try again" };
    await mailIt(env, r);
    await keepIt(db, { ...r, sentAt: at.toISOString(), sentTo: MAIL.seoTo(env), mailed: key(r) });
    return { ok: true, did: "report sent" };
  } catch (e) { console.error("SEO report not sent:", e); return { ok: false, did: "failed, will try again" }; } finally { await db.clear("seo-report").catch(() => {}); }
}

// the last time Vercel called, for the admin
async function seen(db, r) {
  console.log("SEO report, automatic check: " + r.did);
  if (db) await db.put("seo-report-auto", "last", { at: new Date().toISOString(), did: r.did, ok: r.ok }).catch(() => {});
}

async function handle(ctx, method, seg, load) {
  const { env, db, user, q } = ctx, month = seg[1], master = user.role === MASTER;
  if (!db) throw fail(503, NOT_CONNECTED);
  const today = todayIn(DHAKA), current = today.slice(0, 7), prev = shift(current, -1);
  if (!month) {
    if (method !== "GET") throw fail(405, "Not allowed");
    const saved = (await db.all(TABLE)).sort((a, b) => b.month.localeCompare(a.month)), have = new Set(saved.map((x) => x.month));
    const open = [current, prev].filter((m) => m >= FIRST && !have.has(m)).map((m) => ({ month: m, name: monthName(m), soFar: m === current }));
    const due = prev >= FIRST && !have.has(prev) && Number(today.slice(8)) <= 10 ? prev : current;
    return { success: true, master, to: MAIL.seoTo(env).split(",").map((x) => x.trim()), mailReady: MAIL.configured(env), auto: await db.get("seo-report-auto", "last").catch(() => null), next: { month: due, name: monthName(due), day: due === prev ? today : first(shift(due, 1)) },
      reports: [...open, ...saved.map((x) => ({ month: x.month, name: x.name, sentAt: x.sentAt || null, finalAt: x.finalAt || null }))] };
  }
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month) || month < FIRST || month > current) throw fail(404, "There is no report for this month");
  const saved = await db.get(TABLE, month);
  if (method === "GET") {
    if (saved) return { success: true, report: saved };
    const p = await db.get(PREVIEW, month);   // a month without a saved report is made on the spot and kept for six hours
    if (p && Date.now() - Date.parse(p.at) < (q.get("fresh") ? 120000 : 6 * 3600e3)) return { success: true, report: p };
    const r = await build(env, db, load, month);
    await db.put(PREVIEW, month, r).catch(() => {});
    return { success: true, report: r };
  }
  if (method === "POST" && seg[2] === "send") {
    if (!master) throw fail(403, "Only the Master Admin can send the report.");
    if (await db.hit("seo-report-send", 600) > 5) throw fail(429, "Sent several times already. Please wait ten minutes.");
    const r = saved || await build(env, db, load, month);
    if (!usable(r)) throw fail(502, "Google did not answer, so there is nothing to send. Please try again later.");
    try { await mailIt(env, r); } catch (e) { throw e.status ? e : fail(502, "The email could not be sent. " + e.message); }
    // a finished month that is sent by hand counts as sent; "so far" is only a look in between
    if (!r.soFar) await keepIt(db, { ...r, sentAt: new Date().toISOString(), sentTo: MAIL.seoTo(env), mailed: r.mailed || key(r) });
    return { success: true, message: "Sent to " + MAIL.seoTo(env) + "." };
  }
  throw fail(405, "Not allowed");
}

module.exports = { handle, cron, seen, build };
