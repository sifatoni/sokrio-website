// Where the admin saves things.
//   On Vercel: the GitHub repo of the site (every save = one commit, Vercel then republishes the site).
//   On a computer (tools/cms_dev_server.js): a folder on disk.
// Paths are relative to the repo root, e.g. "site/api/v1/content/logos.json" or "cms/logos.json".
"use strict";
const fs = require("fs");
const path = require("path");

function githubStore(opts) {
  const repo = opts.repo, branch = opts.branch, token = opts.token;
  const API = "https://api.github.com/repos/" + repo;
  const H = { Authorization: "Bearer " + token, "User-Agent": "sokrio-cms", "X-GitHub-Api-Version": "2022-11-28" };
  const cache = new Map();

  async function gh(url, init, accept) {
    const r = await fetch(url.startsWith("http") ? url : API + url, { ...(init || {}), headers: { ...H, Accept: accept || "application/vnd.github+json", ...((init && init.headers) || {}) } });
    if (r.status === 404) return null;
    if (!r.ok) {
      const t = await r.text();
      const e = new Error("GitHub " + r.status + ": " + t.slice(0, 200)); e.status = r.status === 409 || r.status === 422 ? 409 : 502; throw e;
    }
    return accept && accept.includes("raw") ? Buffer.from(await r.arrayBuffer()) : r.json();
  }

  async function readBuf(p) {
    if (cache.has(p)) return cache.get(p);
    const b = await gh("/contents/" + p.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(branch), null, "application/vnd.github.raw");
    cache.set(p, b);
    return b;
  }

  async function list(prefix) {
    const ref = await gh("/git/ref/heads/" + branch);
    const t = await gh("/git/trees/" + ref.object.sha + "?recursive=1");
    return t.tree.filter((x) => x.type === "blob" && x.path.startsWith(prefix)).map((x) => ({ path: x.path, size: x.size }));
  }

  async function commit(files, message) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const ref = await gh("/git/ref/heads/" + branch);
        const head = ref.object.sha;
        const hc = await gh("/git/commits/" + head);
        const tree = [];
        for (let i = 0; i < files.length; i += 8) {          // upload up to 8 files at a time
          tree.push(...await Promise.all(files.slice(i, i + 8).map(async (f) => {
            if (f.content == null) return { path: f.path, mode: "100644", type: "blob", sha: null };
            const buf = Buffer.isBuffer(f.content) ? f.content : Buffer.from(String(f.content), "utf8");
            const blob = await gh("/git/blobs", { method: "POST", body: JSON.stringify({ content: buf.toString("base64"), encoding: "base64" }) });
            return { path: f.path, mode: "100644", type: "blob", sha: blob.sha };
          })));
        }
        const nt = await gh("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: hc.tree.sha, tree }) });
        const nc = await gh("/git/commits", { method: "POST", body: JSON.stringify({ message, tree: nt.sha, parents: [head] }) });
        await gh("/git/refs/heads/" + branch, { method: "PATCH", body: JSON.stringify({ sha: nc.sha, force: false }) });
        files.forEach((f) => cache.set(f.path, f.content == null ? null : (Buffer.isBuffer(f.content) ? f.content : Buffer.from(String(f.content), "utf8"))));
        return nc.sha;
      } catch (e) {
        if (e.status !== 409 || attempt === 2) throw e;   // someone else saved at the same moment: try again on top of it
      }
    }
  }
  return { kind: "github", readBuf, list, commit };
}

function folderStore(root) {
  async function readBuf(p) {
    try { return fs.readFileSync(path.join(root, p)); } catch (e) { return null; }
  }
  async function list(prefix) {
    const out = [];
    (function walk(rel) {
      let ents; try { ents = fs.readdirSync(path.join(root, rel), { withFileTypes: true }); } catch (e) { return; }
      for (const d of ents) {
        const r = rel ? rel + "/" + d.name : d.name;
        if (d.isDirectory()) walk(r); else if (r.startsWith(prefix)) out.push({ path: r, size: fs.statSync(path.join(root, r)).size });
      }
    })(prefix.replace(/\/[^/]*$/, ""));
    return out;
  }
  async function commit(files) {
    for (const f of files) {
      const fp = path.join(root, f.path);
      if (f.content == null) { try { fs.unlinkSync(fp); } catch (e) { /* already gone */ } continue; }
      fs.mkdirSync(path.dirname(fp), { recursive: true });
      fs.writeFileSync(fp, f.content);
    }
    return "local";
  }
  return { kind: "folder", readBuf, list, commit };
}

function makeStore(env) {
  if (env.CMS_FOLDER) return folderStore(env.CMS_FOLDER);
  if (!env.GITHUB_TOKEN) return null;
  const repo = env.GITHUB_REPO || (env.VERCEL_GIT_REPO_OWNER && env.VERCEL_GIT_REPO_SLUG ? env.VERCEL_GIT_REPO_OWNER + "/" + env.VERCEL_GIT_REPO_SLUG : "sifatoni/sokrio-website");
  return githubStore({ repo, branch: env.GITHUB_BRANCH || env.VERCEL_GIT_COMMIT_REF || "main", token: env.GITHUB_TOKEN });
}

module.exports = { makeStore };
