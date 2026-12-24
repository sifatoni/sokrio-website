// Search-engine fixes for the new design pages (Home, DMS, Executive Intelligence, Radar), and the
// "Sales force automation" page, which is written here (header, footer and styles come from the DMS page).
// Every step can run again on its own result, so seo.js calls them on each save.
"use strict";

// ---------- counters: the real number in the HTML (the page script still counts up from 0)
function counters(html) {
  const sepAlways = !/dataset\.sep/.test(html);
  let h = html.replace(/(<(\w+)([^>]*\bdata-count="([\d.]+)"[^>]*)>)0(<\/\2>)/g, (x, open, tag, at, end, close) => {
    const g = (k) => { const m = new RegExp("\\bdata-" + k + '="([^"]*)"').exec(at); return m ? m[1] : ""; };
    const dec = +(g("dec") || 0), v = parseFloat(end);
    const s = sepAlways || g("sep") ? v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
    return open + s + g("suf") + close;
  });
  const a = "const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;";
  if (!h.includes("/*count0*/")) h = h.replace(a, () => a + "\n  if (!reduce) $$('[data-count]').forEach(el => { if (!el.dataset.done) el.textContent = '0'; }); /*count0*/");
  return h;
}

// ---------- Executive Intelligence and Radar were one file with both products, shown one at a time.
// Each address now carries only its own product.
function oneProduct(html, path) {
  const key = path === "/sokrio-radar" ? "radar" : "ei";
  const a = html.search(/<div class="page[^"]*" id="page-ei"/), b = html.search(/<div class="page[^"]*" id="page-radar"/);
  if (a < 0 || b < 0) return html;
  const mapSrc = (/<img class="map" src="([^"]+)"/.exec(html) || [])[1];
  const c = html.lastIndexOf("<!--", html.lastIndexOf("PAGE 2", b) > 0 ? html.lastIndexOf("PAGE 2", b) : b), end = html.lastIndexOf("</main>");
  let h = key === "ei" ? html.slice(0, c) + html.slice(end) : html.slice(0, a) + html.slice(b);
  h = h.replace(/<div class="page[^"]*" id="page-(ei|radar)"/, '<div class="page active" id="page-$1"');
  h = h.replace("const $ = (s, r = document) => r.querySelector(s);", "const $ = (s, r = document) => r.querySelector(s) || document.createElement('div'); // parts of the other product are not on this page");
  h = h.replace(/const fromHash = \(\) => \([^\n]*\n/, "const fromHash = () => '" + key + "';\n" +
    (key === "ei" ? "  if (/radar/.test(location.hash)) location.replace('/sokrio-radar');\n" : "  if (/executive/.test(location.hash)) location.replace('/executive-intelligence');\n"));
  h = h.replace("document.title = pages[key].dataset.title;", "");
  if (mapSrc) h = h.replace('<img id="mktMap" alt="">', '<img id="mktMap" src="' + mapSrc + '" alt="Map of Bangladesh by district" loading="lazy">');
  h = h.replace("$('#mktMap').src = $('#mapStage .map').src;", "");
  return h;
}

// ---------- footer links to the product pages and the glossary
function footerLinks(html) {
  html = html.replace(/(<div class="f-brand">\s*)<a [^>]*class="(?:brand|f-logo)"[^>]*>[\s\S]*?<\/a>/, (x, open) => open + '<a href="/" class="f-logo" aria-label="Sokrio home"><img class="on-dark" src="/assets/new/sokrio-logo-white.svg" alt="Sokrio" width="159" height="48" loading="lazy"><img class="on-light" src="/assets/new/sokrio-logo-colour.webp" alt="Sokrio" width="184" height="47" loading="lazy"></a>');
  html = html.replace("<div><h4>Important Links</h4>", '<div class="f-links"><h4>Important Links</h4>');
  if (html.includes('href="/industries">Industries</a>')) return html;
  const more = '<a href="/secondary-sales-tracking">Secondary Sales Tracking</a><a href="/field-force-tracking">Field Force Tracking</a><a href="/industries">Industries</a>';
  if (html.includes('href="/sales-force-automation">Sales Force Automation</a><a href="/glossary">')) return html.replace('Sales Force Automation</a><a href="/glossary">', () => "Sales Force Automation</a>" + more + '<a href="/glossary">');
  return html.replace('<h4>Important Links</h4><a href="/terms-and-conditions">', '<h4>Important Links</h4><a href="/dms">Sokrio DMS</a><a href="/sales-force-automation">Sales Force Automation</a>' + more + '<a href="/glossary">Glossary</a><a href="/terms-and-conditions">');
}

// ---------- first view: the web fonts no longer hold the page back, and the top of the page shows at once
// (the parts further down keep their entrance animation)
const FIRST = '<style id="sk-first">.hp-hero .rv,.dm-hero .rv,.ei-hero .rv,.radar-hero .rv{opacity:1;transform:none;transition:none}' +
  ".dm-chip svg.icon{position:static;flex:none;width:15px;height:15px}" +
  "@media(max-width:760px){" +
  ".live{display:grid;grid-template-columns:auto auto 1fr;gap:4px 10px}.live i{display:none}" +
  ".sg-title{flex:none!important;height:24px!important}" +
  ".askbox{padding:10px;gap:12px}.askbox input{flex:none;width:100%;padding:0 12px;text-overflow:ellipsis}.askbox .btn{width:100%;justify-content:center}" +
  ".dm-dh{align-items:center}.dm-dh .dm-k{font-size:10.5px;letter-spacing:.08em;white-space:nowrap}.dm-up{white-space:nowrap}" +
  ".ay .yr{background:none}" +
  "input,select,textarea{font-size:16px}" +
  "}" +
  // footer: Important Links in two columns (up to 12 links), Social in line with the right edge
  ".f-grid .f-logo{display:inline-block;line-height:0}.f-logo img{display:block;width:159px;height:48px}.f-logo .on-light{display:none;width:184px;height:47px;margin-left:-9px}" +
  // the light theme has a light footer with the coloured logo
  ':root[data-theme="light"] .f-logo .on-dark{display:none}:root[data-theme="light"] .f-logo .on-light{display:block}' +
  ':root[data-theme="light"] .site-footer{background:#e8eef2;color:#0f1a20}:root[data-theme="light"] .f-grid p,:root[data-theme="light"] .f-grid a{color:#44525a!important}:root[data-theme="light"] .f-grid a:hover{color:#00698f!important}' +
  ':root[data-theme="light"] .f-grid .f-row svg{color:#00698f}:root[data-theme="light"] .site-footer .socials a{color:#00698f!important;border-color:rgba(15,26,32,.2)}:root[data-theme="light"] .f-bottom{color:#55636b;border-color:rgba(15,26,32,.14)}' +
  ".f-links{display:grid;grid-template-columns:max-content max-content;grid-template-rows:repeat(7,auto);grid-auto-flow:column;column-gap:32px;align-content:start}.f-links h4{grid-column:1/-1;grid-row:1}" +
  "@media(min-width:1101px){.f-grid{grid-template-columns:minmax(0,295px) auto max-content max-content;justify-content:space-between}.f-contact{max-width:245px}}" +
  "@media(min-width:761px) and (max-width:1100px){.f-grid{grid-template-columns:minmax(0,1fr) max-content}}" +
  "@media(min-width:1221px){.f-contact{max-width:268px}}@media(min-width:1101px) and (max-width:1220px){.f-grid{gap:26px}.f-links{column-gap:22px}}@media(max-width:400px){.f-links{column-gap:18px}}@media(max-width:374px){.f-grid .f-links a{font-size:13px}}@media(max-width:345px){.f-links{display:block}}" +
  "</style>";
function fast(html) {
  const h = html.replace(/(<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*" rel="stylesheet")(\/?>)/g, (x, a, b) => a + ' media="print" onload="this.media=\'all\'"' + b);
  return h.replace(/<style id="sk-first">[\s\S]*?<\/style>/, "").replace("</head>", () => FIRST + "</head>");
}

// links from the text of the Home and DMS pages to the pages that explain one part in detail
const INLINE = {
  "/": [["Trusted by leading brands across 22 industries</p>", "Trusted by leading brands across ", "/industries", "22 industries", "</p>"],
    ["so your field force keeps selling.</p>", "so your ", "/sales-force-automation", "field force", " keeps selling.</p>"],
    ['data-d="2">Sokrio DMS is the operating foundation', 'data-d="2">', "/dms", "Sokrio DMS", " is the operating foundation"],
    ["Based on 6 months of Sokrio DMS data across 450+ users.</p>", "Based on 6 months of Sokrio DMS data across 450+ users. ", "/results", "Read the case studies", "</p>"]],
  "/dms": [["Give leadership live visibility across inventory, channels and secondary sales, so", "Give leadership live visibility across inventory, channels and ", "/secondary-sales-tracking", "secondary sales", ", so"],
    ["Equip your field force to close more deals.", "Equip your ", "/field-force-tracking", "field force", " to close more deals."]]
};
function inlineLinks(html, path) {
  for (const [from, a, href, text, b] of INLINE[path] || []) html = html.replace(from, () => a + '<a href="' + href + '" style="color:inherit;text-decoration:underline;text-underline-offset:3px">' + text + "</a>" + b);
  return html;
}

function enhance(html, path) {
  let h = fast(html);
  if (path === "/executive-intelligence" || path === "/sokrio-radar") h = oneProduct(h, path);
  if (h.includes("data-count=")) h = counters(h);
  return footerLinks(inlineLinks(h, path));
}

// ---------- the "Sales force automation" page (facts from the DMS, Pricing and Results pages)
const arrow = '<svg class="icon"><use href="#i-arrow"/></svg>';
const MODULES = [
  ["Route plans (PJP)", "Decide which SR covers which route on which day, and see planned against actual visits."],
  ["Outlet mapping and visits", "Put every shop on the map, with its visit history and past orders."],
  ["Orders at the shelf", "Take orders on the phone, online or offline, with your trade promotions applied."],
  ["GPS live tracking", "See where the team is now, and confirm that a visit really happened at the shop."],
  ["Attendance", "Day in and day out from the field, so nobody travels to the office just to sign a register."],
  ["Performance and targets", "Follow targets, visits and orders by SR, route and territory while there is still time to act."],
  ["Market surveys", "Collect stock, price and competitor information from the shop during the visit."],
  ["Allowance and leave", "Calculate travel allowance from the real route, and handle leave requests in the same app."]
];
const DAY = [
  ["Check in", "The SR starts the day in the field. Attendance is recorded with time and location."],
  ["Follow the route", "Today's outlets are already in the app, in order."],
  ["Take the order", "Products, prices and offers are on the phone. It works without a signal and syncs later."],
  ["Distributor delivers", "The order goes straight to the distributor for invoice and delivery. Nobody types it again."],
  ["Manager sees it", "Visits, orders and secondary sales show up on the dashboard as they happen."]
];
const COMPARE = [
  ["Built for", "SRs who visit shops every day", "Office teams with long deals", "Company and distributor operations"],
  ["Main job", "Visits, orders and route discipline", "Leads, contacts and follow-ups", "Stock, invoices, delivery and collections"],
  ["Where it is used", "On a phone, on the route, often offline", "On a laptop, online", "On the web, at head office and the distributor"],
  ["In Sokrio", "Included in Sokrio DMS", "Not a CRM", "Included in Sokrio DMS"]
];
const RESULTS = [
  ["89%", "more efficient market visits", "Edible oil and rice", "/results/market-visit-efficiency"],
  ["30%", "more time in every shop", "Edible oil", "/results/shop-visit-time"],
  ["75%", "lower travel allowance bills", "Lubricants", "/results/ta-bill-reduction"],
  ["20%", "more sales", "Dairy and food", "/results/sales-increase"]
];
const SFA_FAQS = [
  { q: "What is sales force automation (SFA)?", a: "Sales force automation is software that runs the daily work of a field sales team: route plans, shop visits, orders, attendance, targets and reports. It replaces paper memos and phone calls with one mobile app." },
  { q: "Does the app work without internet?", a: "Yes. Sales representatives can take orders offline. The data syncs when the phone is back online." },
  { q: "What is the difference between SFA and DMS?", a: "SFA covers the field: visits, routes and orders. A distribution management system (DMS) covers what happens next: distributor stock, invoices, delivery and collections. Sokrio DMS includes both, so an order taken in a shop goes straight to the distributor." },
  { q: "Can it connect to our ERP?", a: "Yes. We build API connections to SAP, Oracle, Microsoft Dynamics, Tally and local custom databases." },
  { q: "How long does it take to start?", a: "Onboarding typically takes 2 to 4 weeks, depending on your scale, integrations and any custom route logic." }
];
const SFA = {
  title: "Sales Force Automation (SFA) Software Bangladesh | Sokrio",
  description: "Sokrio SFA gives your field sales team route plans, offline order taking, GPS tracking, attendance and targets in one app, linked to your distributors.",
  faqs: SFA_FAQS, faqTitle: "Sales force automation: common questions"
};
// the styles of the pages written here and in landing.js
const css = "<style>" +
    ".sf-hero{padding:clamp(150px,17vw,210px) 0 clamp(60px,8vw,100px);background:var(--bg-2)}.sf-hero .section-head{margin:0;max-width:900px}.sf-hero h1{font-size:clamp(38px,5.4vw,70px);text-wrap:balance}" +
    ".sf-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.sf-c{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:26px 24px}" +
    ".sf-c h3{font-size:19px;margin:0 0 10px}.sf-c p{margin:0;color:var(--text-2);line-height:1.6;font-size:15px}" +
    ".sf-day{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,1fr);gap:18px}.sf-day li{border-top:2px solid var(--ei);padding-top:18px}.sf-day b{display:block;font:600 18px/1.3 var(--font-display);margin:0 0 8px}.sf-day span{color:var(--text-2);line-height:1.6;font-size:15px}" +
    ".sf-tw{overflow-x:auto;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}.sf-t{width:100%;border-collapse:collapse;min-width:720px;font-size:15px;line-height:1.55}.sf-t th,.sf-t td{padding:16px 20px;text-align:left;border-bottom:1px solid var(--line);vertical-align:top}.sf-t tr:last-child>*{border-bottom:0}.sf-t td{color:var(--text-2)}@media(max-width:760px){.sf-t{min-width:0}.sf-t,.sf-t tbody,.sf-t tr,.sf-t th,.sf-t td{display:block}.sf-t thead{display:none}.sf-t tr{padding:16px 18px;border-bottom:1px solid var(--line)}.sf-t tr:last-child{border-bottom:0}.sf-t th,.sf-t td{padding:0;border:0}.sf-t th{font-size:16px;margin-bottom:8px}.sf-t td{display:grid;grid-template-columns:52px 1fr;padding:4px 0}.sf-t td::before{content:attr(data-k);font-weight:700;color:var(--ei)}}" +
    ".sf-r{display:block;color:inherit;text-decoration:none}.sf-r b{display:block;font:600 clamp(40px,4.4vw,58px)/1 var(--font-display);color:var(--ei);margin-bottom:12px}.sf-r p{color:var(--text)}.sf-r small{display:block;margin-top:10px;color:var(--text-3);font-size:14px}.sf-r:hover{border-color:var(--ei)}" +
    ".sf-l{color:var(--ei);font-weight:600}.sf-note{margin-top:26px;color:var(--text-2);line-height:1.6;max-width:70ch}" +
    ".section-head h2{text-wrap:balance}@media(max-width:760px){.sf-wide td{grid-template-columns:112px 1fr}}@media(max-width:1100px){.sf-grid{grid-template-columns:repeat(2,1fr)}.sf-day{grid-template-columns:repeat(2,1fr)}}@media(max-width:640px){.sf-grid,.sf-day{grid-template-columns:1fr}.sf-hero .hero-ctas{justify-content:flex-start}}" +
    "</style>";
function sfaHtml(tpl, pageJs) {
  const a = tpl.indexOf("<main>"), b = tpl.lastIndexOf("</main>");
  if (a < 0 || b < a) return null;
  const head = (h, p) => '<div class="section-head"><h2 class="h-l">' + h + "</h2>" + (p ? '<p class="lead">' + p + "</p>" : "") + "</div>";
  const sec = (inner, alt) => '<section class="section"' + (alt ? ' style="background:var(--bg-2)"' : "") + '><div class="wrap">' + inner + "</div></section>\n";
  const body = "<main>\n" + css +
    '<section class="sf-hero"><div class="wrap"><div class="section-head"><span class="eyebrow">Sales force automation (SFA)</span><h1>Sales force automation for teams that sell shop to shop</h1>' +
    '<p class="lead">Plan routes, take orders at the shelf, and see visits, attendance and secondary sales as they happen. Built in Bangladesh, and part of Sokrio DMS.</p>' +
    '<div class="hero-ctas"><a class="btn btn-primary" href="/contact">Start free trial ' + arrow + '</a><a class="btn btn-ghost" href="/contact">Talk to sales</a></div></div></div></section>\n' +
    sec(head("What your field team gets", "One mobile app for the sales representative, one live view for the manager.") +
      '<div class="sf-grid">' + MODULES.map(([t, d]) => '<div class="sf-c"><h3>' + t + "</h3><p>" + d + "</p></div>").join("") + "</div>") +
    sec(head("A working day with Sokrio", "From check-in to the dashboard, without paper in between.") +
      '<ol class="sf-day">' + DAY.map(([t, d]) => "<li><b>" + t + "</b><span>" + d + "</span></li>").join("") + "</ol>", true) +
    sec(head("SFA, CRM or DMS?", "They sound alike, but they do different jobs.") +
      '<div class="sf-tw"><table class="sf-t"><thead><tr><th></th><th scope="col">SFA</th><th scope="col">CRM</th><th scope="col">DMS</th></tr></thead><tbody>' + COMPARE.map((r) => '<tr><th scope="row">' + r[0] + "</th>" + r.slice(1).map((c, i) => '<td data-k="' + ["SFA", "CRM", "DMS"][i] + '">' + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>" +
      '<p class="sf-note">Read more: <a class="sf-l" href="/blogs/sales-force-automation-sfa-vs-crm-field-sales">SFA vs CRM: which does your field team need?</a> Or see the distributor side in <a class="sf-l" href="/dms">Sokrio DMS</a>, <a class="sf-l" href="/field-force-tracking">field force tracking</a> in detail, and <a class="sf-l" href="/features">all features</a>.</p>') +
    sec(head("What Sokrio customers reported", "") +
      '<div class="sf-grid">' + RESULTS.map(([n, t, w, u]) => '<a class="sf-c sf-r" href="' + u + '"><b>' + n + "</b><p>" + t + "</p><small>" + w + "</small></a>").join("") + "</div>", true) +
    '<section class="section"><div class="wrap"><div class="section-head center" style="margin-bottom:0"><h2 class="h-l">See it on your own routes</h2><p class="lead">Book a personalised demo in 30 minutes, then try the full platform with your team. No credit card required.</p>' +
    '<div class="hero-ctas" style="justify-content:center"><a class="btn btn-primary" href="/contact">Start free trial ' + arrow + '</a><a class="btn btn-ghost" href="/pricing">See the packages</a></div></div></div></section>\n';
  const tail = tpl.slice(b).replace(/<script>[\s\S]*?<\/script>\n?/g, "");
  return tpl.slice(0, a) + body + tail.replace(/<\/body>/, pageJs + "\n</body>");
}

const LAND = require("./landing");
/** the pages written by hand: path -> { title, description, faqs, faqTitle } */
const WRITTEN = { "/sales-force-automation": SFA, ...LAND.PAGES };
const writtenHtml = (path, tpl, pageJs) => (path === "/sales-force-automation" ? sfaHtml(tpl, pageJs) : LAND.html(tpl, pageJs, path, css, arrow));

module.exports = { enhance, WRITTEN, writtenHtml };
