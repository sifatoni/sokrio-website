// Admin -> Analytics: the website's Google Analytics numbers, read with Google's own API (free) and shown in the admin.
//   GET /analytics/live                  the last 30 minutes
//   GET /analytics/report?range=7        today | 7 | 28 | 90 (days, today included)
// Vercel setting (Environment Variables):
//   GA_SERVICE_ACCOUNT   the whole JSON key file of a Google Cloud service account that is a Viewer of the Analytics property
//   GA_PROPERTY_ID       optional, only when the property changes (this is the number in the Analytics address, not the G-... ID)
// Read only. Only totals come back from Google, never anything about one person.
"use strict";
const crypto = require("crypto");
const { MASTER } = require("./access");

const PROPERTY = "571524802";   // "Sokrio website"
const API = "https://analyticsdata.googleapis.com/v1beta/properties/";
const RANGES = { today: 1, 7: 7, 28: 28, 90: 90 };

const CHANNELS = {
  "Organic Search": "Google and other search", Direct: "Typed the address or a saved link", "Organic Social": "Social media", Referral: "Links on other websites",
  Email: "Email", "Paid Search": "Search ads", "Paid Social": "Social media ads", "Organic Video": "Video sites", "AI Assistant": "AI assistants (ChatGPT and others)", Display: "Banner ads",
  "Organic Shopping": "Shopping sites", "Cross-network": "Google ads", "Paid Other": "Other ads", SMS: "SMS", Unassigned: "Not known"
};
const SOURCES = { "(direct)": "Direct", "(not set)": "Not known", "(data not available)": "Not known yet", google: "Google", bing: "Bing", yahoo: "Yahoo", duckduckgo: "DuckDuckGo", "chatgpt.com": "ChatGPT", "facebook.com": "Facebook", "m.facebook.com": "Facebook (phone)", "l.facebook.com": "Facebook (link)", "lm.facebook.com": "Facebook (phone link)", "linkedin.com": "LinkedIn", "lnkd.in": "LinkedIn (link)", "youtube.com": "YouTube" };
const EVENTS = {
  page_view: "Page opened", session_start: "Visit started", first_visit: "First-time visitor", user_engagement: "Stayed on a page", scroll: "Scrolled to the end of a page", click: "Clicked a link to another website",
  generate_lead: "Contact form sent", video_start: "Video started", video_progress: "Video watched further", video_complete: "Video watched to the end", form_start: "Started filling a form", form_submit: "Form submitted",
  file_download: "File downloaded", view_search_results: "Searched on the website"
};
const DEVICES = { mobile: "Phone", desktop: "Computer", tablet: "Tablet", "smart tv": "TV" };
const PAGES = { "/": "Home", "/dms": "DMS", "/sokrio-radar": "Sokrio Radar", "/executive-intelligence": "Executive Intelligence", "/blogs": "Blogs", "/faq": "FAQ", "/results": "Results (case studies)" };
const unknown = (s) => (!s || s === "(not set)" || s === "(other)" ? "Not known" : s);

class NotReady extends Error { constructor(reason, message) { super(message); this.reason = reason; } }

// ---------- the key and the login to Google
function readKey(env) {
  const raw = String(env.GA_SERVICE_ACCOUNT || "").trim();
  if (!raw) throw new NotReady("no-key", "Google Analytics is not connected to the admin yet.");
  let k = null;
  try { k = JSON.parse(raw); } catch (e) { /* handled below */ }
  if (!k || !k.client_email || !k.private_key) throw new NotReady("bad-key", "GA_SERVICE_ACCOUNT in Vercel is not a complete key file. Open the downloaded .json file, copy everything from { to } and paste it again.");
  return { email: k.client_email, key: String(k.private_key).replace(/\\n/g, "\n"), id: k.private_key_id };
}
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
let login = null;   // { email, id, token, until }
async function accessToken(k) {
  if (login && login.email === k.email && login.id === k.id && login.until > Date.now()) return login.token;
  const t = Math.floor(Date.now() / 1000);
  const head = b64({ alg: "RS256", typ: "JWT", kid: k.id }) + "." + b64({ iss: k.email, scope: "https://www.googleapis.com/auth/analytics.readonly", aud: "https://oauth2.googleapis.com/token", iat: t, exp: t + 3600 });
  let sig;
  try { sig = crypto.createSign("RSA-SHA256").update(head).sign(k.key).toString("base64url"); } catch (e) { throw new NotReady("bad-key", "The private key in GA_SERVICE_ACCOUNT is damaged. Paste the whole .json file again."); }
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", signal: AbortSignal.timeout(10000), body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + sig }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) {
    if (r.status >= 500) throw Object.assign(new Error("Google did not answer. Please try again in a minute."), { status: 502 });
    throw new NotReady("bad-key", "Google did not accept the key. It may have been deleted. Make a new key and paste it in Vercel.");
  }
  login = { email: k.email, id: k.id, token: d.access_token, until: Date.now() + ((d.expires_in || 3600) - 120) * 1000 };
  return login.token;
}
async function ask(env, k, method, body) {
  const property = String(env.GA_PROPERTY_ID || PROPERTY).replace(/\D/g, "");
  const r = await fetch(API + property + ":" + method, { method: "POST", signal: AbortSignal.timeout(20000), headers: { Authorization: "Bearer " + await accessToken(k), "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (r.ok) return d;
  const e = d.error || {}, text = JSON.stringify(e);
  console.error("Google Analytics", r.status, e.status, e.message);
  if (r.status === 401) login = null;
  if (/SERVICE_DISABLED|has not been used in project|it is disabled/.test(text)) throw new NotReady("api-off", "The Google Analytics Data API is not switched on in the Google Cloud project yet. If you just switched it on, wait a few minutes.");
  if (r.status === 403) throw new NotReady("no-access", "The key works, but it may not read this Analytics property yet. Add the email below as a Viewer.");
  if (r.status === 429) throw Object.assign(new Error("Google's hourly limit is reached. The numbers will be back within an hour."), { status: 429 });
  throw Object.assign(new Error("Google Analytics did not answer. Please try again in a minute."), { status: 502 });
}

// ---------- helpers for Google's answers
const D = (...n) => n.map((name) => ({ name })), M = D;
const rows = (r) => ((r && r.rows) || []).map((x) => ({ d: (x.dimensionValues || []).map((v) => v.value || ""), m: (x.metricValues || []).map((v) => Number(v.value) || 0) }));
const totals = (r, n) => (rows(r)[0] || { m: Array(n).fill(0) }).m;
const merge = (list) => { const o = new Map(); for (const x of list) { const y = o.get(x.name); if (y) y.value += x.value; else o.set(x.name, { ...x }); } return [...o.values()].sort((a, b) => b.value - a.value); };
const top = (metric, limit) => ({ orderBys: [{ metric: { metricName: metric }, desc: true }], limit });
const place = (city, country) => (unknown(city) === "Not known" ? (unknown(country) === "Not known" ? "Not known" : country + " (city not known)") : city + ", " + country);

function pageName(p, titles) {
  p = (p || "/").replace(/\/index\.html$/, "/").replace(/(.)\/$/, "$1");
  if (PAGES[p]) return PAGES[p];
  if (titles[p]) return titles[p];
  const last = decodeURIComponentSafe(p.split("/").pop()).replace(/\.html?$/, "").replace(/[-_]+/g, " ").trim();
  return last ? last.charAt(0).toUpperCase() + last.slice(1) : p;
}
function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }

// ---------- answers are kept for a moment, so several people looking at once do not use up Google's limit
const kept = new Map();
function keep(key, seconds, make) {
  const k = kept.get(key);
  if (k && k.until > Date.now()) return k.value;
  const value = make();
  kept.set(key, { until: Date.now() + seconds * 1000, value });
  value.catch(() => kept.delete(key));
  return value;
}

async function live(env, k) {
  const q = (body) => ask(env, k, "runRealtimeReport", body);
  const [all, five, minutes, pages, places, events, devices] = await Promise.all([
    q({ metrics: M("activeUsers", "screenPageViews") }),
    q({ metrics: M("activeUsers"), minuteRanges: [{ startMinutesAgo: 4, endMinutesAgo: 0 }] }),
    q({ dimensions: D("minutesAgo"), metrics: M("activeUsers") }),
    q({ dimensions: D("unifiedScreenName"), metrics: M("activeUsers", "screenPageViews"), ...top("screenPageViews", 8) }),
    q({ dimensions: D("country", "city"), metrics: M("activeUsers"), ...top("activeUsers", 8) }),
    q({ dimensions: D("eventName"), metrics: M("eventCount"), ...top("eventCount", 10) }),
    q({ dimensions: D("deviceCategory"), metrics: M("activeUsers") })
  ]);
  const perMinute = Array(30).fill(0);
  for (const x of rows(minutes)) { const i = Number(x.d[0]); if (i >= 0 && i < 30) perMinute[29 - i] = x.m[0]; }
  const [users, views] = totals(all, 2);
  return {
    at: new Date().toISOString(), users, views, users5: totals(five, 1)[0], perMinute,
    pages: rows(pages).map((x) => ({ name: unknown(x.d[0]).replace(/\s*\|\s*Sokrio.*$/i, ""), value: x.m[1], users: x.m[0] })),
    places: merge(rows(places).map((x) => ({ name: place(x.d[1], x.d[0]), value: x.m[0] }))),
    events: rows(events).map((x) => ({ key: x.d[0], name: EVENTS[x.d[0]] || x.d[0], value: x.m[0] })),
    devices: merge(rows(devices).map((x) => ({ name: DEVICES[x.d[0]] || unknown(x.d[0]), value: x.m[0] })))
  };
}

async function report(env, k, range, titles) {
  const n = RANGES[range], ago = (d) => (d === 0 ? "today" : d + "daysAgo");
  const now = [{ startDate: ago(n - 1), endDate: "today" }], before = [{ startDate: ago(2 * n - 1), endDate: ago(n) }];
  const SUM = M("activeUsers", "newUsers", "sessions", "screenPageViews", "averageSessionDuration", "engagementRate");
  const LEADS = { dimensionFilter: { filter: { fieldName: "eventName", stringFilter: { value: "generate_lead" } } } };
  const batch = (...requests) => ask(env, k, "batchRunReports", { requests }).then((d) => d.reports || []);
  const [a, b, c] = await Promise.all([
    batch({ dateRanges: now, metrics: SUM }, { dateRanges: before, metrics: SUM },
      { dateRanges: now, dimensions: D(n === 1 ? "hour" : "date"), metrics: M("activeUsers", "screenPageViews"), limit: 100 },
      { dateRanges: now, dimensions: D("pagePath"), metrics: M("screenPageViews", "activeUsers"), ...top("screenPageViews", 30) },
      { dateRanges: now, dimensions: D("sessionDefaultChannelGroup"), metrics: M("sessions"), ...top("sessions", 20) }),
    batch({ dateRanges: now, dimensions: D("sessionSource"), metrics: M("sessions"), ...top("sessions", 12) },
      { dateRanges: now, dimensions: D("country"), metrics: M("activeUsers"), ...top("activeUsers", 10) },
      { dateRanges: now, dimensions: D("country", "city"), metrics: M("activeUsers"), ...top("activeUsers", 12) },
      { dateRanges: now, dimensions: D("deviceCategory"), metrics: M("activeUsers"), ...top("activeUsers", 5) },
      { dateRanges: now, dimensions: D("eventName"), metrics: M("eventCount"), ...top("eventCount", 25) }),
    batch({ dateRanges: now, metrics: M("eventCount"), ...LEADS }, { dateRanges: before, metrics: M("eventCount"), ...LEADS })
  ]);
  const sum = (r, leads) => { const [users, newUsers, visits, views, seconds, engaged] = totals(r, 6); return { users, newUsers, visits, views, seconds: Math.round(seconds), engaged, leads: totals(leads, 1)[0] }; };

  // days (or hours) with nobody are missing in Google's answer: put them back as 0
  const got = new Map(rows(a[2]).map((x) => [x.d[0], x.m])), zone = ((a[2] && a[2].metadata) || {}).timeZone || "Asia/Dhaka", trend = [];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  if (n === 1) {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
    for (let h = 0; h <= hour; h++) { const m = got.get(String(h).padStart(2, "0")) || [0, 0]; trend.push({ t: String(h), users: m[0], views: m[1] }); }
  } else {
    const end = Date.parse(today + "T00:00:00Z");
    for (let i = n - 1; i >= 0; i--) { const day = new Date(end - i * 864e5).toISOString().slice(0, 10), m = got.get(day.replace(/-/g, "")) || [0, 0]; trend.push({ t: day, users: m[0], views: m[1] }); }
  }
  const pages = new Map();
  for (const x of rows(a[3])) {
    const path = x.d[0].replace(/\/index\.html$/, "/").replace(/(.)\/$/, "$1") || "/", p = pages.get(path);
    if (p) { p.value += x.m[0]; p.users = Math.max(p.users, x.m[1]); } else pages.set(path, { path, name: pageName(path, titles), value: x.m[0], users: x.m[1] });
  }
  return {
    at: new Date().toISOString(), range, zone, now: sum(a[0], c[0]), before: sum(a[1], c[1]), trend,
    pages: [...pages.values()].sort((x, y) => y.value - x.value).slice(0, 10),
    channels: merge(rows(a[4]).map((x) => ({ name: CHANNELS[x.d[0]] || unknown(x.d[0]), value: x.m[0] }))),
    sources: merge(rows(b[0]).map((x) => ({ name: SOURCES[x.d[0]] || x.d[0], value: x.m[0] }))).slice(0, 8),
    countries: merge(rows(b[1]).map((x) => ({ name: unknown(x.d[0]), value: x.m[0] }))).slice(0, 8),
    cities: merge(rows(b[2]).map((x) => ({ name: place(x.d[1], x.d[0]), value: x.m[0] }))).slice(0, 8),
    devices: merge(rows(b[3]).map((x) => ({ name: DEVICES[x.d[0]] || unknown(x.d[0]), value: x.m[0] }))),
    events: rows(b[4]).map((x) => ({ key: x.d[0], name: EVENTS[x.d[0]] || x.d[0], value: x.m[0] }))
  };
}

// loadTitles: () -> { "/blogs/x": "The post's title", ... }
async function handle(ctx, method, seg, loadTitles) {
  if (method !== "GET") throw Object.assign(new Error("Not allowed"), { status: 405 });
  const { env, user, q } = ctx, master = user.role === MASTER;
  let k = null;
  try {
    k = readKey(env);
    if (seg[1] === "live") return { success: true, connected: true, live: await keep("live", 25, () => live(env, k)) };
    if (seg[1] === "report") {
      const range = Object.prototype.hasOwnProperty.call(RANGES, q.get("range")) ? q.get("range") : "7";
      return { success: true, connected: true, report: await keep("report-" + range, 300, async () => report(env, k, range, await loadTitles().catch(() => ({})))) };
    }
  } catch (e) {
    if (!(e instanceof NotReady)) throw e;
    // the Master Admin sees what is missing; the others only that it is not ready
    return { success: true, connected: false, reason: master ? e.reason : "ask-master", message: master ? e.message : "Google Analytics is not connected yet. Please ask the Master Admin.", email: master && k ? k.email : null };
  }
  throw Object.assign(new Error("Not found"), { status: 404 });
}

module.exports = { handle };
