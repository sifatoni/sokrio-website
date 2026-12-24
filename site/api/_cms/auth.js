// Admin login. The email and password live only in the host's settings (environment variables),
// never in the repo:  ADMIN_EMAIL, ADMIN_PASSWORD  (and optionally AUTH_SECRET).
// That is the Master Admin. HR, Marketing and Sales logins are in access.js.
"use strict";
const crypto = require("crypto");

const ACCESS_SECONDS = 12 * 3600;        // the admin screens stay logged in for 12 hours ...
const REFRESH_SECONDS = 14 * 24 * 3600;  // ... and renew themselves for up to 14 days
const COOKIE = "sk_admin";

function b64u(buf) { return Buffer.from(buf).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }
function unb64u(s) { return Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64"); }

function secret(env) {
  // without AUTH_SECRET the key is made from the password + token, so changing the password logs everyone out
  return crypto.createHash("sha256").update("sokrio-cms|" + (env.AUTH_SECRET || "") + "|" + (env.ADMIN_PASSWORD || "") + "|" + (env.GITHUB_TOKEN || env.CMS_FOLDER || "")).digest();
}

function sign(payload, env) {
  const h = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const p = b64u(JSON.stringify(payload));
  const s = b64u(crypto.createHmac("sha256", secret(env)).update(h + "." + p).digest());
  return h + "." + p + "." + s;
}

function verify(token, env, type) {
  try {
    const [h, p, s] = String(token || "").split(".");
    if (!h || !p || !s) return null;
    const good = crypto.createHmac("sha256", secret(env)).update(h + "." + p).digest();
    const got = unb64u(s);
    if (got.length !== good.length || !crypto.timingSafeEqual(got, good)) return null;
    const data = JSON.parse(unb64u(p).toString("utf8"));
    if (!data.exp || data.exp * 1000 < Date.now()) return null;
    if ((data.typ || "access") !== type) return null;
    return data;
  } catch (e) { return null; }
}

function same(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

function user(env) {
  return { id: "admin", email: "admin@sokrio.com", name: env.ADMIN_NAME || "Master Admin", role: "SuperAdmin", areas: [] };
}

function tokens(env, u) {
  const t = Math.floor(Date.now() / 1000);
  return {
    accessToken: sign({ sub: u.id, email: u.email, name: u.name, role: u.role, areas: u.areas, pv: u.pv, iat: t, exp: t + ACCESS_SECONDS }, env),
    refresh: sign({ sub: u.id, email: u.email, pv: u.pv, typ: "refresh", iat: t, exp: t + REFRESH_SECONDS }, env),
    user: u
  };
}

function cookie(value, maxAge, secure) {
  return COOKIE + "=" + value + "; Path=/api/cms; HttpOnly; SameSite=Strict; Max-Age=" + maxAge + (secure ? "; Secure" : "");
}

function readCookie(req) {
  const m = new RegExp("(?:^|;\\s*)" + COOKIE + "=([^;]+)").exec(req.headers.cookie || "");
  return m ? m[1] : null;
}

function bearer(req) {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || "");
  return m ? m[1] : null;
}

module.exports = { sign, verify, same, user, tokens, cookie, readCookie, bearer, REFRESH_SECONDS };
