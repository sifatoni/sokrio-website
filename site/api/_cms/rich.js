/*
 * Image and table codes in blog posts (the admin editor's "Image" and "Table" buttons write them).
 * The admin keeps the codes; the public post gets real HTML.
 *
 *   [image src="/uploads/x.webp" width="60%" align="center" alt="..." caption="..."]
 *   [table]
 *   | Header 1 | Header 2 |
 *   | cell     | cell     |
 *   [/table]
 *
 * In the editor each line is its own paragraph (<p>..</p>), or lines joined by Shift+Enter (<br>).
 */
"use strict";

const STYLE = '<style>' +
  '.prose-sokrio .sk-fig{margin:28px 0;max-width:100%}' +
  '.prose-sokrio .sk-fig img{display:block;width:100%;height:auto;border-radius:10px}' +
  '.prose-sokrio .sk-fig figcaption{margin-top:8px;font-size:14px;line-height:1.5;opacity:.7;text-align:center}' +
  '.prose-sokrio .sk-fig.sk-center{margin-left:auto;margin-right:auto}' +
  '.prose-sokrio .sk-fig.sk-left{float:left;margin:6px 28px 18px 0}' +
  '.prose-sokrio .sk-fig.sk-right{float:right;margin:6px 0 18px 28px}' +
  '.prose-sokrio h2,.prose-sokrio h3,.prose-sokrio .sk-table-wrap{clear:both}' +
  '.prose-sokrio .sk-table-wrap{overflow-x:auto;margin:28px 0;-webkit-overflow-scrolling:touch}' +
  '.prose-sokrio .sk-table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.55}' +
  '.prose-sokrio .sk-table th,.prose-sokrio .sk-table td{padding:10px 14px;border:1px solid rgba(127,127,127,.35);text-align:left;vertical-align:top}' +
  '.prose-sokrio .sk-table th{background:rgba(127,127,127,.14);font-weight:600}' +
  '@media (max-width:640px){.prose-sokrio .sk-fig.sk-left,.prose-sokrio .sk-fig.sk-right{float:none;width:100%!important;margin:24px 0}' +
  '.prose-sokrio .sk-table th,.prose-sokrio .sk-table td{padding:8px 10px;white-space:nowrap}}' +
  '</style>';

function decode(s) {
  return String(s).replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/[“”]/g, '"');
}
function attr(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

function parseAttrs(s) {
  const out = {}; let m;
  const re = /(\w+)\s*=\s*"([^"]*)"/g;
  while ((m = re.exec(decode(s)))) out[m[1].toLowerCase()] = m[2].trim();
  return out;
}

function image(a) {
  const src = a.src || "";
  if (!/^(\/[^\s"]*|https?:\/\/[^\s"]+)$/i.test(src)) return null;
  const w = /^\d{1,4}(\.\d+)?(%|px)$/.test(a.width || "") ? a.width : "100%";
  const align = /^(left|right|center|centre)$/.test(a.align || "") ? a.align.replace("centre", "center") : "center";
  const cap = a.caption ? "<figcaption>" + attr(a.caption) + "</figcaption>" : "";
  return '<figure class="sk-fig sk-' + align + '" style="width:' + w + '"><img src="' + attr(src) + '" alt="' + attr(a.alt || a.caption || "") + '" loading="lazy">' + cap + "</figure>";
}

function table(inner) {
  const lines = inner.replace(/<\/p>\s*<p[^>]*>/g, "\n").replace(/<br\s*\/?>/g, "\n").replace(/<\/?p[^>]*>/g, "\n").split("\n").map((l) => l.trim()).filter(Boolean);
  const rows = lines.filter((l) => l.includes("|") && !/^\|?[\s:|-]+\|?$/.test(decode(l)))
    .map((l) => l.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
  if (!rows.length) return null;
  const n = Math.max(...rows.map((r) => r.length));
  const cells = (r, tag) => "<tr>" + Array.from({ length: n }, (_, i) => "<" + tag + ">" + (r[i] || "") + "</" + tag + ">").join("") + "</tr>";
  return '<div class="sk-table-wrap"><table class="sk-table"><thead>' + cells(rows[0], "th") + "</thead><tbody>" + rows.slice(1).map((r) => cells(r, "td")).join("") + "</tbody></table></div>";
}

function render(html) {
  if (!html || !/\[(image|table)\b/i.test(html)) return html;
  let used = false;
  let out = html.replace(/<p[^>]*>\s*\[table\]\s*(?:<br\s*\/?>)?([\s\S]*?)(?:<br\s*\/?>)?\s*\[\/table\]\s*<\/p>/gi, (all, inner) => { const t = table(inner); if (t) used = true; return t || all; })
    .replace(/<p[^>]*>\s*\[table\]\s*<\/p>([\s\S]*?)<p[^>]*>\s*\[\/table\]\s*<\/p>/gi, (all, inner) => { const t = table(inner); if (t) used = true; return t || all; })
    .replace(/<p[^>]*>\s*\[image\s+([^\]]*)\]\s*<\/p>/gi, (all, a) => { const f = image(parseAttrs(a)); if (f) used = true; return f || all; })
    .replace(/\[image\s+([^\]<]*)\]/gi, (all, a) => { const f = image(parseAttrs(a)); if (f) used = true; return f || all; });
  return used ? STYLE + out : out;
}

module.exports = { render };
