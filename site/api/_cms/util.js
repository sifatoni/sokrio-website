// Small helpers for the admin backend (no outside packages).
"use strict";
const crypto = require("crypto");

function slugify(s) {
  return String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "item";
}

function newId(prefix) {
  return (prefix || "c") + Date.now().toString(36) + crypto.randomBytes(5).toString("hex");
}

function now() { return new Date().toISOString(); }

function readBody(req, limit) {
  limit = limit || 4.4 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size > limit) { reject(Object.assign(new Error("File is too big (max 4 MB)."), { status: 413 })); req.destroy(); } else parts.push(c); });
    req.on("end", () => resolve(Buffer.concat(parts)));
    req.on("error", reject);
  });
}

function parseJson(buf) {
  if (!buf || !buf.length) return {};
  try { return JSON.parse(buf.toString("utf8")); } catch (e) { throw Object.assign(new Error("Bad JSON"), { status: 400 }); }
}

// multipart/form-data -> { fields: {}, files: [{ name, filename, type, data }] }
function parseMultipart(buf, contentType) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || "");
  if (!m) throw Object.assign(new Error("Bad upload"), { status: 400 });
  const boundary = Buffer.from("--" + (m[1] || m[2]).trim());
  const out = { fields: {}, files: [] };
  let pos = buf.indexOf(boundary);
  while (pos !== -1) {
    const start = pos + boundary.length;
    if (buf.slice(start, start + 2).toString() === "--") break;
    const headEnd = buf.indexOf("\r\n\r\n", start);
    if (headEnd === -1) break;
    const head = buf.slice(start + 2, headEnd).toString("utf8");
    const next = buf.indexOf(boundary, headEnd + 4);
    if (next === -1) break;
    const data = buf.slice(headEnd + 4, next - 2);           // minus the \r\n before the boundary
    const name = (/name="([^"]*)"/i.exec(head) || [])[1];
    const filename = (/filename="([^"]*)"/i.exec(head) || [])[1];
    const type = ((/content-type:\s*([^\r\n]+)/i.exec(head) || [])[1] || "application/octet-stream").trim();
    if (filename !== undefined) out.files.push({ name, filename, type, data });
    else if (name) out.fields[name] = data.toString("utf8");
    pos = next;
  }
  return out;
}

// (width, height) of a webp / png / jpg / gif / svg, or null
function imgSize(d) {
  try {
    if (!d || d.length < 30) return null;
    if (d.toString("ascii", 0, 4) === "RIFF" && d.toString("ascii", 8, 12) === "WEBP") {
      const c = d.toString("ascii", 12, 16);
      if (c === "VP8X") return [1 + d.readUIntLE(24, 3), 1 + d.readUIntLE(27, 3)];
      if (c === "VP8L") { const b = d.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
      if (c === "VP8 ") return [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff];
    }
    if (d[0] === 0x89 && d.toString("ascii", 1, 4) === "PNG") return [d.readUInt32BE(16), d.readUInt32BE(20)];
    if (d.toString("ascii", 0, 3) === "GIF") return [d.readUInt16LE(6), d.readUInt16LE(8)];
    if (d[0] === 0xff && d[1] === 0xd8) {
      let i = 2;
      while (i < d.length) {
        while (d[i] === 0xff) i++;
        const mk = d[i++]; const len = d.readUInt16BE(i);
        if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(mk)) return [d.readUInt16BE(i + 5), d.readUInt16BE(i + 3)];
        i += len;
      }
    }
    const t = d.slice(0, 3000).toString("utf8");
    if (t.includes("<svg")) {
      const vb = /viewBox="[\d.\s-]*?([\d.]+)[\s,]+([\d.]+)"/.exec(t);
      if (vb) return [parseFloat(vb[1]), parseFloat(vb[2])];
    }
  } catch (e) { /* unknown format */ }
  return null;
}

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

function byOrder(a, b) {
  return (Number(a.order) || 0) - (Number(b.order) || 0) || String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
}

module.exports = { slugify, newId, now, readBody, parseJson, parseMultipart, imgSize, esc, byOrder };
