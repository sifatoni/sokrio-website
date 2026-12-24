// The admin start page. Each role gets its own dashboard, made only from the parts that role may use.
// Only real numbers: no database = those numbers are left out.
"use strict";
const { MASTER, allUsers } = require("./access");
const { NOT_CONNECTED } = require("./db");
const MAIL = require("./mail");

const HEAD = {
  [MASTER]: ["Master Admin Dashboard", "Everything on the website and in the admin, in one place."],
  HR: ["HR Dashboard", "Job openings and notices on the Sokrio website."],
  Marketing: ["Marketing Dashboard", "Blog, media, newsletter and search settings."],
  Sales: ["Sales Dashboard", "New leads from the Contact page, and newsletter subscribers."]
};
const newest = (key) => (a, b) => String(b[key] || b.createdAt || "").localeCompare(String(a[key] || a.createdAt || ""));
const day = (s) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }) : "");
const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");

async function overview(ctx, { loadList, readJson, loadSeo }) {
  const { user, db, env } = ctx, master = user.role === MASTER;
  const can = (a) => master || user.areas.includes(a);
  const cards = [], lists = [], notes = [], links = [];
  let dbDown = !db;
  const fromDb = async (t) => { if (!db) return null; try { return await db.all(t); } catch (e) { dbDown = true; return null; } };

  const [jobs, sent, notices, inquiries, subs, posts, media, seo, users] = await Promise.all([
    can("jobs") ? loadList(ctx, "jobs", "jobs", async () => ((await readJson(ctx.store, "site/api/v1/jobs.json")) || {}).jobs || []) : null,
    can("jobs") && db ? db.counts("applied").catch(() => null) : null,
    can("notices") ? loadList(ctx, "notices", "notices") : null,
    can("inquiries") ? fromDb("inquiries") : null,
    can("newsletter") ? fromDb("subscribers") : null,
    can("posts") ? loadList(ctx, "posts", "posts", async () => ((await readJson(ctx.store, "site/api/v1/posts/public@limit=100.json")) || {}).posts || []) : null,
    can("media") ? readJson(ctx.store, "cms/media.json") : null,
    can("seo") ? loadSeo() : null,
    master && db ? allUsers(db).catch(() => null) : null
  ]);

  if (inquiries) {
    const n = (...s) => inquiries.filter((x) => s.includes(x.status)).length;
    cards.push({ label: "New inquiries", value: n("NEW"), sub: "waiting for a first reply", href: "/inquiries", color: "#F59E0B" });
    if (!master) cards.push({ label: "In follow-up", value: n("CONTACTED", "IN_PROGRESS"), sub: "contacted or in progress", href: "/inquiries", color: "#0EA5E9" },
      { label: "Closed", value: n("CLOSED"), sub: "of " + plural(inquiries.length, "inquiry", "inquiries") + " in total", href: "/inquiries", color: "#10B981" });
    lists.push({ title: "Latest inquiries", href: "/inquiries", empty: "Messages from the Contact page will appear here.",
      items: inquiries.sort(newest("createdAt")).slice(0, 6).map((x) => ({ title: x.name, sub: [x.product, x.country, day(x.createdAt)].filter(Boolean).join(" · "), badge: x.status })) });
  }
  if (jobs) {
    const n = (s) => jobs.filter((x) => x.status === s).length;
    cards.push({ label: "Open jobs", value: n("OPEN"), sub: "shown on the Careers page", href: "/jobs", color: "#10B981" });
    if (!master) cards.push({ label: "Draft and closed jobs", value: jobs.length - n("OPEN"), sub: plural(n("DRAFT"), "draft") + ", " + n("CLOSED") + " closed", href: "/jobs", color: "#8B5CF6" });
    if (sent) cards.push({ label: "Applications received", value: Object.values(sent).reduce((a, b) => a + b, 0), sub: "counted from 24 Dec 2026", href: "/jobs", color: "#0EA5E9" });
    lists.push({ title: "Job openings", href: "/jobs", empty: "No job openings yet.",
      items: jobs.slice().sort(newest("createdAt")).slice(0, 6).map((x) => ({ title: x.title, sub: [x.location, sent ? plural(sent[x.id] || 0, "application") : ""].filter(Boolean).join(" · "), badge: x.status })) });
    notes.push("Job applications and CVs are emailed to " + MAIL.jobsTo(env) + ".");
  }
  if (notices) {
    const live = notices.filter((x) => x.isActive && (!x.expiresAt || new Date(x.expiresAt) > new Date()));
    cards.push({ label: "Live notices", value: live.length, sub: "showing on the website now", href: "/notices", color: "#F59E0B" });
    if (!master) lists.push({ title: "Notices", href: "/notices", empty: "No notices yet.",
      items: notices.slice(0, 6).map((x) => ({ title: x.title, sub: x.expiresAt ? "Ends " + day(x.expiresAt) : "No end date", badge: live.includes(x) ? "ACTIVE" : "INACTIVE" })) });
  }
  if (posts) {
    const pub = posts.filter((x) => x.status === "PUBLISHED").length;
    cards.push({ label: "Published posts", value: pub, sub: plural(posts.filter((x) => x.status === "DRAFT").length, "draft") + " waiting", href: "/blog", color: "#0EA5E9" });
    lists.push({ title: "Latest blog posts", href: "/blog", empty: "No blog posts yet.",
      items: posts.slice().sort(newest("publishedAt")).slice(0, 6).map((x) => ({ title: x.title, sub: day(x.publishedAt || x.createdAt), badge: x.status })) });
  }
  if (subs) {
    cards.push({ label: "Newsletter subscribers", value: subs.length, sub: "from the website footer", href: "/newsletter", color: "#8B5CF6" });
    if (!master) lists.push({ title: "Latest subscribers", href: "/newsletter", empty: "New sign-ups from the footer will appear here.",
      items: subs.sort(newest("createdAt")).slice(0, 6).map((x) => ({ title: x.email, sub: day(x.createdAt) })) });
  }
  if (media && !master) cards.push({ label: "Media files", value: (media.media || []).length, sub: "images and PDFs", href: "/media", color: "#10B981" });
  if (seo && !master) {
    const none = seo.pages.filter((p) => !p.description).length;
    cards.push({ label: "Pages with SEO settings", value: seo.pages.length, sub: none ? none + " without a description" : "all have a description", href: "/seo", color: "#F59E0B" });
  }
  if (users) {
    const on = users.filter((u) => u.active && u.hash);
    cards.push({ label: "Staff accounts", value: on.length, sub: "besides the Master Admin", href: "/settings/users", color: "#10B981" });
    lists.push({ title: "Staff logins", href: "/settings/users", empty: "No accounts yet.",
      items: users.slice(0, 6).map((u) => ({ title: u.email, sub: u.role + " · " + (u.lastLoginAt ? "last login " + day(u.lastLoginAt) : u.hash ? "never logged in" : "no password yet"), badge: u.active && u.hash ? "ACTIVE" : "INACTIVE" })) });
  }
  if (can("inquiries")) notes.push("Contact page messages are also emailed to " + MAIL.contactTo(env) + ".");
  if (dbDown && (master || can("inquiries") || can("newsletter"))) notes.unshift(db ? "The database did not answer, so some numbers are missing." : NOT_CONNECTED);

  const link = (a, label, href) => { if (can(a)) links.push({ label, href }); };
  link("jobs", "Post a job", "/jobs"); link("notices", "Add a notice", "/notices"); link("posts", "Write a blog post", "/blog/editor"); link("media", "Upload media", "/media");
  link("content", "Edit website content", "/content"); link("inquiries", "Open inquiries", "/inquiries"); link("newsletter", "Newsletter", "/newsletter"); link("seo", "SEO settings", "/seo");
  if (master) links.push({ label: "Users & roles", href: "/settings/users" });

  const h = HEAD[user.role] || [user.role + " Dashboard", ""];
  return { success: true, title: h[0], subtitle: h[1], cards, lists, links, notes };
}

module.exports = { overview };
