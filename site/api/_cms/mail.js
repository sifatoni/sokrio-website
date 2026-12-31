// Send one email through an SMTP mailbox (no outside packages). Used for website inquiries.
// Settings (Vercel -> Project -> Settings -> Environment Variables):
//   SMTP_USER   the mailbox that sends, e.g. info@sokrio.com (Zoho Mail)
//   SMTP_PASS   its password; with two-factor sign-in, an app password made in Zoho Mail
//   SMTP_HOST   optional, default smtp.zoho.com        SMTP_PORT  optional, default 465 (SSL)
//   MAIL_TO     optional, who gets the newsletter sign-ups (comma separated), default SMTP_USER
//   CONTACT_MAIL_TO optional, who gets the Contact page messages (comma separated), default: Sales, see TO below
//   SEO_MAIL_TO optional, who gets the monthly SEO report (comma separated), default: see TO below
//   JOBS_MAIL_TO optional, who gets job applications with the CV attached (comma separated), default: HR, see TO below
"use strict";
const tls = require("tls");
const crypto = require("crypto");

const TO = { contact: "akib@sokrio.com", jobs: "nawshin@sokrio.com", seo: "sahiuddin@sokrio.com, sifat@sokrio.com" };
const contactTo = (env) => env.CONTACT_MAIL_TO || TO.contact;
const jobsTo = (env) => env.JOBS_MAIL_TO || TO.jobs;
const seoTo = (env) => env.SEO_MAIL_TO || TO.seo;

function b64(s) { return Buffer.from(String(s), "utf8").toString("base64"); }
function hdr(s) { s = String(s).replace(/[\r\n]+/g, " "); return /^[\x20-\x7e]*$/.test(s) ? s : "=?UTF-8?B?" + b64(s) + "?="; }
function addr(s) { return String(s || "").replace(/[\r\n<>"]/g, "").trim(); }

function configured(env) { return !!(env.SMTP_USER && env.SMTP_PASS); }

// msg = { subject, text, html?, replyTo, to?, attachments?: [{ filename, type, data: Buffer }] }
// msg.to (comma separated) overrides MAIL_TO, e.g. job applications go to JOBS_MAIL_TO.
function send(env, msg) {
  const host = env.SMTP_HOST || "smtp.zoho.com", port = Number(env.SMTP_PORT) || 465;
  const from = addr(env.SMTP_USER);
  const to = String(msg.to || env.MAIL_TO || env.SMTP_USER).split(",").map(addr).filter(Boolean);
  const wrap = (buf) => buf.toString("base64").replace(/.{1,76}/g, "$&\r\n");
  const files = (msg.attachments || []).filter((a) => a && a.data && a.data.length);
  const plain = ["Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(Buffer.from(String(msg.text), "utf8"))];
  let textPart = plain;
  if (msg.html) {   // the same message twice: mail programs show the last one they can
    const alt = "sokrio-alt-" + crypto.randomBytes(12).toString("hex");
    textPart = ["Content-Type: multipart/alternative; boundary=\"" + alt + "\"", "", "--" + alt, ...plain, "--" + alt,
      "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(Buffer.from(String(msg.html), "utf8")), "--" + alt + "--", ""];
  }
  let content;
  if (!files.length) content = textPart;
  else {
    const bound = "sokrio-" + crypto.randomBytes(12).toString("hex");
    const fname = (n) => String(n || "file").replace(/[\r\n"\\]/g, "_");
    content = ["Content-Type: multipart/mixed; boundary=\"" + bound + "\"", "", "--" + bound, ...textPart];
    for (const a of files) {
      content.push("--" + bound, "Content-Type: " + String(a.type || "application/octet-stream").replace(/[\r\n;"]/g, "") + "; name=\"" + fname(a.filename) + "\"",
        "Content-Disposition: attachment; filename=\"" + fname(a.filename) + "\"", "Content-Transfer-Encoding: base64", "", wrap(a.data));
    }
    content.push("--" + bound + "--", "");
  }
  const data = [
    "From: " + hdr("Sokrio Website") + " <" + from + ">",
    "To: " + to.join(", "),
    msg.replyTo ? "Reply-To: " + addr(msg.replyTo) : null,
    "Subject: " + hdr(msg.subject),
    "Date: " + new Date().toUTCString(),
    "Message-ID: <" + crypto.randomBytes(12).toString("hex") + "@" + (from.split("@")[1] || "sokrio.com") + ">",
    "MIME-Version: 1.0",
    ...content
  ].filter((x) => x != null).join("\r\n");

  return new Promise((resolve, reject) => {
    const sock = tls.connect({ host, port, servername: host });
    let buf = "", waiting = null;
    const done = (err) => { try { sock.end(); } catch (e) { /* closed */ } err ? reject(err) : resolve(); };
    sock.setTimeout(15000, () => done(new Error("Mail server did not answer")));
    sock.on("error", done);
    const check = () => {
      if (!waiting) return;
      const lines = buf.split("\r\n");
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i])) {                     // last line of a reply
          const w = waiting; waiting = null;
          buf = lines.slice(i + 1).join("\r\n");
          w(lines[i]);
          return;
        }
      }
    };
    sock.on("data", (d) => { buf += d.toString("utf8"); check(); });
    const step = (cmd, ok) => new Promise((res, rej) => {
      waiting = (line) => (ok.test(line) ? res(line) : rej(new Error("Mail server said: " + line.slice(0, 160))));
      if (cmd != null) sock.write(cmd + "\r\n"); else check();
    });
    (async () => {
      await step(null, /^220/);
      await step("EHLO sokrio-website", /^250/);
      await step("AUTH PLAIN " + b64("\0" + env.SMTP_USER + "\0" + env.SMTP_PASS), /^235/);
      await step("MAIL FROM:<" + from + ">", /^250/);
      for (const t of to) await step("RCPT TO:<" + t + ">", /^25/);
      await step("DATA", /^354/);
      await step(data.replace(/\r\n\./g, "\r\n..") + "\r\n.", /^250/);
      sock.write("QUIT\r\n");
      done();
    })().catch(done);
  });
}

module.exports = { send, configured, contactTo, jobsTo, seoTo };
