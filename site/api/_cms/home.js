// Writes the admin's Logos / Testimonials / Awards / FAQs into the new-design homepage (site/index.html).
// Same result as cms_home() in tools/newdesign.py, so a later run of that script gives the same page.
"use strict";
const { esc, imgSize, byOrder } = require("./util");

async function renderHome(html, data, readBuf) {
  let h = html;
  const done = [];

  const logos = (data.logos || []).filter((x) => x.logoUrl).sort(byOrder);
  if (logos.length) {
    const spans = [];
    for (const x of logos) {
      let sz = null;
      const p = String(x.logoUrl).replace(/^https?:\/\/[^/]+/, "").split("?")[0];
      if (p.startsWith("/")) { const b = await readBuf("site" + decodeURIComponent(p)); if (b) sz = imgSize(b); }
      const r = sz && sz[1] ? sz[0] / sz[1] : 2.0;
      let hh = Math.min(Math.sqrt(3400 / r), 54, 118 / r);
      const w = Math.round(hh * r); hh = Math.round(hh);
      spans.push('<span><img src="' + esc(x.logoUrl) + '" alt="' + esc(x.altText || x.name) + '" width="' + w + '" height="' + hh + '" style="width:' + w + "px;height:" + hh + 'px"></span>');
    }
    const one = spans.join("");
    const before = h;
    h = h.replace(/(<div class="lg-move">\s*)[\s\S]*?(\s*<\/div><\/div>)/, (m, a, b) => a + one + one + b);
    done.push(h !== before || before.includes(one + one) ? "logos" : "logos NOT FOUND");
  }

  const ts = (data.testimonials || []).filter((x) => x.quote).sort(byOrder);
  if (ts.length) {
    const figs = ts.map((x, k) => '      <figure class="tc' + (k === 0 ? " on" : "") + '" style="margin:0"><div class="ph"><img src="' + esc(x.avatarUrl) + '" alt="' + esc(x.name) + '" loading="lazy"></div><div><blockquote>' + esc(x.quote) + "</blockquote><cite><b>" + esc(x.name) + "</b>" + esc(x.role) + "</cite></div></figure>").join("\n");
    const dots = '<i class="on"></i>' + "<i></i>".repeat(ts.length - 1);
    h = h.replace(/(<div class="tcar rv" id="tcar">\n)[\s\S]*?(\n\s*<\/div>\s*<div class="tdots" id="tdots">)/, (m, a, b) => a + figs + b);
    h = h.replace(/(<div class="tdots" id="tdots">)[\s\S]*?(<\/div>)/, (m, a, b) => a + dots + b);
    done.push("testimonials");
  }

  const aw = (data.awards || []).filter((x) => x.imageUrl).sort(byOrder);
  if (aw.length) {
    const rows = aw.map((x, k) => {
      let t = String(x.title || "").trim();
      const m = /\s*\((\d{4})\)\s*$/.exec(t);
      const yr = m ? m[1] : "";
      if (m) t = t.slice(0, m.index);
      const parts = t.split(/\s+[—–-]\s+/);
      const name = parts[0].trim(), sub = parts.length > 1 ? parts.slice(1).join(" — ").trim() : "";
      const white = String(x.imageUrl).includes("-white") ? " white" : "";
      return '      <div class="ay rv" data-d="' + Math.min(k + 1, 6) + '"><span class="yr">' + esc(yr) + '</span><div class="card"><div class="im' + white + '"><img src="' + esc(x.imageUrl) + '" alt="' + esc(x.altText || name) + '" loading="lazy"></div><p><b>' + esc(name) + "</b><span>" + esc(sub) + "</span></p></div></div>";
    }).join("\n");
    h = h.replace(/(<div class="aw-line">\n)[\s\S]*?(\n\s*<\/div>\s*<div class="trust2">)/, (m, a, b) => a + rows + b);
    done.push("awards");
  }

  const fq = (data.faqs || []).filter((x) => x.question && x.isActive !== false).sort(byOrder);
  if (fq.length) {
    const items = fq.map((x, k) => "      <details" + (k === 0 ? " open" : "") + "><summary>" + esc(x.question) + "<i></i></summary><p>" + esc(x.answer) + "</p></details>").join("\n");
    h = h.replace(/(<div class="wrap faq">[\s\S]*?<div class="rv" data-d="1">\n)[\s\S]*?(\n\s*<\/div>\s*<\/div>\s*<\/section>)/, (m, a, b) => a + items + b);
    done.push("faqs");
  }
  return { html: h, done };
}

module.exports = { renderHome };
