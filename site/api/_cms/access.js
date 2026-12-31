// Who may do what in the admin.
//   Master Admin (SuperAdmin): everything. Login = ADMIN_EMAIL / ADMIN_PASSWORD in the Vercel settings; admin@sokrio.com always works as its email.
//   HR, Marketing, Sales:      only their own areas (below). The Master Admin can change them in Settings -> Users & Roles.
// Every request is checked here on the server; the menu in the browser only hides what is not allowed.
"use strict";
const crypto = require("crypto");
const { promisify } = require("util");
const scrypt = promisify(crypto.scrypt);
const U = require("./util");
const { NOT_CONNECTED } = require("./db");

const MASTER = "SuperAdmin", MASTER_EMAIL = "admin@sokrio.com";
const AREAS = [
  ["posts", "Blog Posts"], ["jobs", "Job Openings"], ["media", "Media Library"], ["content", "Website Content"], ["notices", "Notices & Banners"],
  ["newsletter", "Newsletter"], ["inquiries", "Inquiries & Leads"], ["seo", "SEO Settings"], ["analytics", "Analytics"], ["settings", "Site Settings & Monitoring"]
];
const ROLES = {
  HR: { description: "Job openings and notices", areas: ["jobs", "notices"] },
  Marketing: { description: "Blog, media, website content, newsletter, SEO and analytics", areas: ["posts", "media", "content", "newsletter", "seo", "analytics"] },
  Sales: { description: "Inquiries, newsletter and website content", areas: ["content", "newsletter", "inquiries"] }
};
const START = "2026-12-24T00:00:00.000Z";
const FIRST_USERS = [["hr@sokrio.com", "HR Team", "HR"], ["marketing@sokrio.com", "Marketing Team", "Marketing"], ["sales@sokrio.com", "Sales Team", "Sales"]]
  .map(([email, name, role]) => ({ email, name, role, active: true, createdAt: START }));

const fail = (status, message) => Object.assign(new Error(message), { status });
const mail = (s) => String(s || "").trim().toLowerCase();
const uid = (email) => "u" + crypto.createHash("sha1").update(mail(email)).digest("hex").slice(0, 16);
const isMasterEmail = (env, email) => mail(email) === MASTER_EMAIL || mail(email) === mail(env.ADMIN_EMAIL);

// ---------- which area a request belongs to. Anything not listed is for the Master Admin only.
function mayUse(user, method, seg) {
  if (user.role === MASTER) return true;
  const [a, b] = seg, has = (x) => user.areas.includes(x);
  if (a === "dashboard") return method === "GET";
  if (a === "content") return has(b === "inquiries" ? "inquiries" : "content");
  if (a === "media" && method === "POST" && b === "upload") return has("media") || has("content") || has("posts");   // picture fields in those screens
  if (a === "seo-report") return has("analytics");
  if (["posts", "jobs", "media", "notices", "newsletter", "seo", "analytics"].includes(a)) return has(a);
  if (a === "system") return has("settings");
  if (a === "settings") return !["users", "roles"].includes(b) && has("settings");
  return false;
}

// ---------- passwords (only a salted scrypt hash is kept)
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString("hex") + "$" + (await scrypt(String(pw), salt, 32)).toString("hex");
}
async function checkPassword(pw, saved) {
  const [s, h] = String(saved || "").split("$");
  if (!s || !h) return false;
  return crypto.timingSafeEqual(await scrypt(String(pw), Buffer.from(s, "hex"), 32), Buffer.from(h, "hex"));
}
function newPassword() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from({ length: 14 }, () => abc[crypto.randomInt(abc.length)]).join("");
}
const stamp = (u) => crypto.createHash("sha256").update(String(u.hash)).digest("hex").slice(0, 12);   // changes with the password: old logins stop working

// ---------- users and roles
async function getUser(db, email) {
  email = mail(email);
  const u = await db.get("users", email) || FIRST_USERS.find((x) => x.email === email) || null;
  return u && !u.deleted ? u : null;
}
async function allUsers(db) {
  const saved = await db.all("users"), have = new Set(saved.map((u) => u.email));
  return [...FIRST_USERS.filter((u) => !have.has(u.email)), ...saved.filter((u) => !u.deleted)].sort((a, b) => a.email.localeCompare(b.email));
}
const saveUser = (db, u) => db.put("users", u.email, u);
async function areasOf(db, role) {
  if (role === MASTER) return AREAS.map((a) => a[0]);
  const saved = await db.get("roles", role);
  return saved ? saved.areas : ROLES[role] ? ROLES[role].areas : [];
}
const session = (u, areas) => ({ id: uid(u.email), email: u.email, name: u.name || u.email, role: u.role, areas, pv: stamp(u) });

// email + password -> the user to log in, or null
async function signIn(db, email, password) {
  const u = await getUser(db, email);
  if (!u || !u.active || !u.hash || !(await checkPassword(password, u.hash))) return null;
  u.lastLoginAt = U.now(); await saveUser(db, u);
  return session(u, await areasOf(db, u.role));
}
// a login token -> the user as he or she is now (switched off, new password or new role take effect at once), or null
async function current(db, token) {
  const u = await getUser(db, token.email);
  if (!u || !u.active || !u.hash || stamp(u) !== token.pv) return null;
  return session(u, await areasOf(db, u.role));
}

// ---------- Settings -> Users & Roles (Master Admin only)
async function manage(ctx, method, seg, body) {
  const { db, env, user } = ctx, [, what, id, action] = seg;
  if (!db) throw fail(503, NOT_CONNECTED);
  const master = { id: "admin", email: MASTER_EMAIL, name: "Master Admin", role: MASTER, active: true, createdAt: "2026-12-03T00:00:00.000Z", lastLoginAt: ((await db.get("logins", "admin")) || {}).at || null };

  if (what === "roles") {
    if (method === "GET") {
      const users = await allUsers(db), n = (r) => users.filter((u) => u.role === r).length;
      const perm = (ids) => ids.map((x) => ({ id: x, name: (AREAS.find((a) => a[0] === x) || [x, x])[1] }));
      const roles = [];
      for (const r of Object.keys(ROLES)) roles.push({ id: r, name: r, description: ROLES[r].description, permissions: perm(await areasOf(db, r)), _count: { users: n(r) } });
      roles.push({ id: MASTER, name: MASTER, description: "Full access to everything", permissions: perm(AREAS.map((a) => a[0])), _count: { users: n(MASTER) + 1 } });
      return { success: true, roles, allPermissions: perm(AREAS.map((a) => a[0])) };
    }
    if (method === "PUT" && Object.keys(ROLES).includes(id) && action === "permissions") {
      const ids = AREAS.map((a) => a[0]).filter((x) => (body.permissionIds || []).includes(x));
      await db.put("roles", id, { areas: ids });
      return { success: true };
    }
    throw fail(405, "Not allowed");
  }

  const roleOf = (r) => { if (r !== MASTER && !Object.keys(ROLES).includes(r)) throw fail(400, "Choose a role"); return r; };
  if (method === "GET" && !id) {
    return { success: true, users: [master, ...await allUsers(db)].map((u) => ({ id: u.id || uid(u.email), email: u.email, name: u.name, isApproved: !!(u.id || (u.active && u.hash)), noPassword: !u.id && !u.hash, role: { name: u.role }, roleId: u.role, lastLoginAt: u.lastLoginAt || null, createdAt: u.createdAt })) };
  }
  if (method === "POST" && !id) {
    const email = mail(body.email);
    if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]{2,}$/.test(email)) throw fail(400, "Give a valid email address");
    if (isMasterEmail(env, email) || await getUser(db, email)) throw fail(409, "This email already has an account");
    if (body.password && String(body.password).length < 10) throw fail(400, "The password needs at least 10 characters");
    const pw = body.password || newPassword();
    await saveUser(db, { email, name: String(body.name || "").trim().slice(0, 80) || email, role: roleOf(body.roleId), active: true, hash: await hashPassword(pw), createdAt: U.now() });
    return { success: true, tempPassword: pw };
  }
  if (id === "admin") throw fail(400, "The Master Admin account is managed in the Vercel project settings (ADMIN_PASSWORD).");
  const u = (await allUsers(db)).find((x) => uid(x.email) === id);
  if (!u) throw fail(404, "User not found");
  if (user.id === id && action !== "reset-password") throw fail(400, "You cannot change your own account");
  if (method === "DELETE" || (method === "POST" && action === "reject")) {
    if (FIRST_USERS.some((x) => x.email === u.email)) await db.put("users", u.email, { email: u.email, deleted: true }); else await db.del("users", u.email);
    return { success: true };
  }
  if (method !== "POST") throw fail(405, "Not allowed");
  let extra = {};
  if (action === "role") u.role = roleOf(body.roleId);
  else if (action === "deactivate") u.active = false;
  else if (action === "approve") {
    if (!u.hash) throw fail(400, "Press \"Reset Pass\" first: this account has no password yet.");
    u.active = true;
  } else if (action === "reset-password") { const pw = newPassword(); u.hash = await hashPassword(pw); u.active = true; extra = { temporaryPassword: pw }; }
  else throw fail(404, "Not found");
  await saveUser(db, u);
  return { success: true, ...extra };
}

module.exports = { MASTER, MASTER_EMAIL, AREAS, ROLES, mayUse, isMasterEmail, signIn, current, manage, allUsers };
