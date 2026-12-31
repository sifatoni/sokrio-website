// Small private database (Upstash Redis, connected in Vercel -> Storage) for things that must not go into
// the GitHub repo: staff logins, inquiries, newsletter subscribers and campaign drafts.
// Vercel adds the address and key by itself when the database is connected (KV_REST_API_URL / KV_REST_API_TOKEN,
// or the UPSTASH_REDIS_REST_... names, with or without a prefix).
"use strict";

const NOT_CONNECTED = "The database is not connected yet. In Vercel open the project -> Storage -> Upstash for Redis, connect it to this project, then redeploy.";

function find(env, re) { const k = Object.keys(env).find((n) => re.test(n) && env[n]); return k && env[k]; }

function makeDb(env) {
  const url = find(env, /(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/), token = find(env, /(KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN)$/);
  if (!url || !token) return null;
  const K = (k) => "sokrio:" + k;
  async function cmd(...args) {
    const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.error) throw Object.assign(new Error("Database error " + r.status), { status: 502 });
    return d.result;
  }
  const parse = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };
  return {
    get: async (table, id) => { const s = await cmd("HGET", K(table), id); return s == null ? null : parse(s); },
    all: async (table) => ((await cmd("HVALS", K(table))) || []).map(parse).filter(Boolean),
    put: (table, id, obj) => cmd("HSET", K(table), id, JSON.stringify(obj)),
    del: (table, id) => cmd("HDEL", K(table), id),
    count: (table, id) => cmd("HINCRBY", K(table), id, 1),
    counts: async (table) => { const a = (await cmd("HGETALL", K(table))) || [], o = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = Number(a[i + 1]) || 0; return o; },
    // how many times "key" was tried in the last "seconds"
    hit: async (key, seconds) => { const n = await cmd("INCR", K("try:" + key)); if (n === 1) await cmd("EXPIRE", K("try:" + key), seconds); return n; },
    clear: (key) => cmd("DEL", K("try:" + key)),
    // true for the first one who asks; the others get false until "seconds" have passed or it is cleared
    lock: async (key, seconds) => (await cmd("SET", K("try:" + key), "1", "NX", "EX", seconds)) === "OK"
  };
}

module.exports = { makeDb, NOT_CONNECTED };
