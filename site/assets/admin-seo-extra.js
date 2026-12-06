/*
 * Admin -> SEO: four extra tabs next to Global SEO / Page-by-Page / Sitemap / Robots.txt.
 *   Analytics      Google Analytics 4 ID, Google Search Console and Bing verification codes
 *   Redirects      old address -> new address (301)
 *   FAQs & Videos  questions and YouTube videos shown on a page (and given to Google as structured data)
 *   Glossary       the terms on sokrio.com/glossary
 * Talks to the admin backend: GET / PUT /api/v1/seo/extra (api/cms.js, api/_cms/seo-more.js).
 * Loaded by portable.js on the admin pages.
 */
(function () {
  if (window.__sokrioSeoExtra) return;
  window.__sokrioSeoExtra = true;

  var TABS = [
    { key: "tracking", icon: "📈", label: "Analytics" },
    { key: "redirects", icon: "↪️", label: "Redirects" },
    { key: "extras", icon: "❓", label: "FAQs & Videos" },
    { key: "glossary", icon: "📖", label: "Glossary" }
  ];
  var ON = "color: rgb(56, 189, 248); font-weight: 600; border-bottom-color: rgb(56, 189, 248);";
  var BTN = "display:flex;align-items:center;gap:8px;padding:12px 20px;font-size:14px;font-weight:500;color:rgb(148,163,184);background:transparent;border:none;border-bottom:2px solid transparent;cursor:pointer;transition:.2s;white-space:nowrap;";

  var state = { active: null, data: null, loading: false, msg: {}, page: "/", gq: "" };
  var bar = null, panel = null;

  // ---------- talking to the backend
  function token() { try { return localStorage.getItem("sokrio_admin_token"); } catch (e) { return null; } }
  function api(method, body, retried) {
    var h = { "Content-Type": "application/json" }, t = token();
    if (t) h.Authorization = "Bearer " + t;
    return fetch("/api/v1/seo/extra", { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      if (r.status === 401 && !retried) {
        return fetch("/api/v1/auth/refresh", { method: "POST", credentials: "same-origin" }).then(function (x) { return x.json(); }).then(function (d) {
          if (!d || !d.accessToken) throw new Error("Please log in again.");
          try { localStorage.setItem("sokrio_admin_token", d.accessToken); } catch (e) {}
          return api(method, body, true);
        });
      }
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || d.success === false) throw new Error(d.message || ("Error " + r.status));
        return d;
      });
    });
  }

  // ---------- small helpers
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function css() {
    if (document.getElementById("xs-css")) return;
    var s = document.createElement("style");
    s.id = "xs-css";
    s.textContent = [
      "[data-xs-on] > button:not([data-xs]){color:rgb(148,163,184)!important;font-weight:500!important;border-bottom-color:transparent!important}",
      ".xs{color:#e2e8f0;font-size:14px}.xs *{box-sizing:border-box}",
      ".xs-grid{display:grid;grid-template-columns:1.2fr .8fr;gap:28px;align-items:start}@media(max-width:1100px){.xs-grid{grid-template-columns:1fr}}",
      ".xs-card{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:24px;margin-bottom:20px}",
      ".xs h3{margin:0 0 6px;font-size:16px;font-weight:700;color:#f1f5f9}.xs .sub{margin:0 0 18px;color:#94a3b8;font-size:13px;line-height:1.55}",
      ".xs label{display:block;font-size:13px;font-weight:600;color:#cbd5e1;margin:16px 0 6px}",
      ".xs input,.xs textarea,.xs select{width:100%;background:rgba(15,23,42,.6);border:1px solid rgba(255,255,255,.12);color:#e2e8f0;border-radius:10px;padding:10px 12px;font:inherit;outline:none}",
      ".xs input:focus,.xs textarea:focus,.xs select:focus{border-color:rgb(56,189,248)}",
      ".xs textarea{min-height:76px;resize:vertical;line-height:1.5}",
      ".xs .help{color:#94a3b8;font-size:12.5px;margin-top:6px;line-height:1.5}",
      ".xs .btn{display:inline-flex;align-items:center;gap:6px;border:none;border-radius:10px;padding:10px 18px;font:600 14px inherit;cursor:pointer}",
      ".xs .pri{background:linear-gradient(135deg,#0ea5e9,#6366f1);color:#fff}.xs .pri[disabled]{opacity:.6;cursor:wait}",
      ".xs .sec{background:rgba(255,255,255,.06);color:#e2e8f0;border:1px solid rgba(255,255,255,.12)}",
      ".xs .del{background:transparent;color:#f87171;border:1px solid rgba(248,113,113,.35);padding:8px 10px}",
      ".xs .mini{padding:6px 10px;font-size:12px}",
      ".xs .bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:20px}",
      ".xs .ok{color:#4ade80}.xs .err{color:#f87171}.xs .msg{font-size:13px}",
      ".xs table{width:100%;border-collapse:collapse}.xs th{text-align:left;font-size:12px;color:#94a3b8;font-weight:600;padding:0 8px 8px}",
      ".xs td{padding:6px 8px;vertical-align:top;border-top:1px solid rgba(255,255,255,.06)}.xs td input{padding:8px 10px}",
      ".xs .item{border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px;margin-top:12px;background:rgba(0,0,0,.12)}",
      ".xs .item-h{display:flex;justify-content:space-between;align-items:center;gap:8px;color:#94a3b8;font-size:12px;font-weight:600}",
      ".xs .item-h span{display:flex;gap:6px}",
      ".xs .note{background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.25);color:#bae6fd;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.5;margin:0 0 14px}",
      ".xs a{color:rgb(56,189,248)}.xs code{background:rgba(255,255,255,.08);padding:1px 6px;border-radius:6px;font-size:12.5px}",
      ".xs ol{margin:8px 0 0;padding-left:20px;color:#cbd5e1;line-height:1.7;font-size:13px}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ---------- finding the SEO screen and adding the tabs
  function findBar() {
    if (!/^\/admin\/seo\/?$/.test(location.pathname)) return null;
    var bs = document.querySelectorAll("main button");
    for (var i = 0; i < bs.length; i++) if (/Robots\.txt/.test(bs[i].textContent) && bs[i].parentElement) return bs[i].parentElement;
    return null;
  }
  function reactContent() {
    var out = [];
    if (!bar || !bar.parentElement) return out;
    var kids = bar.parentElement.children;
    var after = false;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] === bar) { after = true; continue; }
      if (after && kids[i] !== panel) out.push(kids[i]);
    }
    return out;
  }
  function setActive(key) {
    state.active = key;
    if (key) bar.setAttribute("data-xs-on", "1"); else bar.removeAttribute("data-xs-on");
    Array.prototype.forEach.call(bar.querySelectorAll("button[data-xs]"), function (b) { b.setAttribute("style", BTN + (b.getAttribute("data-xs") === key ? ON : "")); });
    reactContent().forEach(function (el) { el.style.display = key ? "none" : ""; });
    panel.style.display = key ? "" : "none";
    if (key) { if (!state.data && !state.loading) load(); else render(); }
  }
  function mount() {
    var b = findBar();
    if (!b) { if (bar && !document.contains(bar)) { bar = null; panel = null; } return; }
    if (b === bar && bar.querySelector("button[data-xs]") && panel && document.contains(panel)) return;
    bar = b; css();
    if (!bar.querySelector("button[data-xs]")) {
      TABS.forEach(function (t) {
        var x = document.createElement("button");
        x.type = "button"; x.setAttribute("data-xs", t.key); x.setAttribute("style", BTN);
        x.innerHTML = "<span>" + t.icon + "</span><span>" + t.label + "</span>";
        x.addEventListener("click", function (e) { e.preventDefault(); setActive(t.key); });
        bar.appendChild(x);
      });
      bar.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (btn && !btn.hasAttribute("data-xs") && state.active) setActive(null);
      }, true);
    }
    if (!panel || !document.contains(panel)) {
      panel = document.createElement("div");
      panel.className = "xs"; panel.style.display = "none";
      bar.parentElement.appendChild(panel);
      panel.addEventListener("input", onInput);
      panel.addEventListener("change", onInput);
      panel.addEventListener("click", onClick);
    }
    if (state.active) setActive(state.active);
  }
  setInterval(mount, 500);
  mount();

  function load() {
    state.loading = true; render();
    api("GET").then(function (d) { state.data = d; state.loading = false; render(); })
      .catch(function (e) { state.loading = false; state.msg[state.active] = { err: e.message }; render(); });
  }

  // ---------- drawing
  function msgHtml(key) {
    var m = state.msg[key];
    if (!m) return "";
    return '<span class="msg ' + (m.err ? "err" : "ok") + '">' + esc(m.err || m.ok) + "</span>";
  }
  function saveBar(key, label) {
    return '<div class="bar"><button class="btn pri" data-act="save" data-key="' + key + '"' + (state.saving ? " disabled" : "") + ">" + (state.saving === key ? "Saving…" : "💾 " + (label || "Save")) + "</button>" + msgHtml(key) + "</div>";
  }
  function render() {
    if (!panel || !state.active) return;
    if (state.loading || !state.data) { panel.innerHTML = state.msg[state.active] && state.msg[state.active].err ? '<div class="xs-card"><span class="err">' + esc(state.msg[state.active].err) + "</span></div>" : '<div class="xs-card">Loading…</div>'; return; }
    var focus = document.activeElement && panel.contains(document.activeElement) ? document.activeElement.getAttribute("data-f") : null;
    panel.innerHTML = ({ tracking: tracking, redirects: redirects, extras: extras, glossary: glossary })[state.active]();
    if (focus) { var el = panel.querySelector('[data-f="' + focus + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
  }

  function tracking() {
    var t = state.data.tracking;
    return '<div class="xs-grid"><div class="xs-card"><h3>Analytics & search engine verification</h3><p class="sub">Connect sokrio.com to Google Analytics, Google Search Console and Bing Webmaster Tools. The codes are added to every page of the website.</p>' +
      '<label>Google Analytics 4 – Measurement ID</label><input data-f="ga4Id" value="' + esc(t.ga4Id) + '" placeholder="G-XXXXXXXXXX">' +
      '<div class="help">Leave empty to turn Google Analytics off. A sent Contact form is counted as the event <code>generate_lead</code>; a started video as <code>video_start</code>.</div>' +
      '<label>Google Search Console – verification code</label><input data-f="googleVerification" value="' + esc(t.googleVerification) + '" placeholder="Paste the code or the whole &lt;meta name=&quot;google-site-verification&quot; …&gt; tag">' +
      '<label>Bing Webmaster Tools – verification code</label><input data-f="bingVerification" value="' + esc(t.bingVerification) + '" placeholder="Paste the code or the whole &lt;meta name=&quot;msvalidate.01&quot; …&gt; tag">' +
      saveBar("tracking") + "</div>" +
      '<div><div class="xs-card"><h3>Where to find these</h3>' +
      "<p class=\"sub\" style=\"margin:0\"><b>Google Analytics:</b></p><ol><li>analytics.google.com → Admin → Create → Property (name: Sokrio website).</li><li>Data streams → Web → <code>https://sokrio.com</code>.</li><li>Copy the <b>Measurement ID</b> (starts with G-) and paste it here.</li><li>Later: Admin → Events → mark <code>generate_lead</code> as a key event.</li></ol>" +
      "<p class=\"sub\" style=\"margin:14px 0 0\"><b>Google Search Console:</b></p><ol><li>search.google.com/search-console → Add property → <b>URL prefix</b> → <code>https://sokrio.com</code>.</li><li>Choose <b>HTML tag</b>, copy it, paste it here and Save.</li><li>Wait about a minute, then press <b>Verify</b> in Search Console.</li><li>Sitemaps → submit <code>sitemap.xml</code>.</li></ol>" +
      "<p class=\"sub\" style=\"margin:14px 0 0\"><b>Bing:</b> bing.com/webmasters → Import from Google Search Console (easiest), or Add site → HTML Meta Tag → paste here.</p>" +
      '<p class="help" style="margin-top:14px">The codes only work once the website runs on sokrio.com.</p></div></div></div>';
  }

  function redirects() {
    var list = state.data.redirects;
    var rows = list.map(function (r, i) {
      return "<tr><td><input data-f=\"r" + i + "from\" data-list=\"redirects\" data-i=\"" + i + "\" data-k=\"from\" value=\"" + esc(r.from) + "\" placeholder=\"/blogs/old-post\"></td>" +
        "<td><input data-f=\"r" + i + "to\" data-list=\"redirects\" data-i=\"" + i + "\" data-k=\"to\" value=\"" + esc(r.to) + "\" placeholder=\"/blogs/new-post\"></td>" +
        "<td><input data-f=\"r" + i + "note\" data-list=\"redirects\" data-i=\"" + i + "\" data-k=\"note\" value=\"" + esc(r.note) + "\" placeholder=\"Optional\"></td>" +
        '<td style="width:44px"><button class="btn del" title="Remove" data-act="del" data-list="redirects" data-i="' + i + '">✕</button></td></tr>';
    }).join("");
    return '<div class="xs-card"><h3>Redirects (301)</h3><p class="sub">When a page is removed or gets a new address, send its visitors and its Google ranking to the new page. ' +
      "Old address = a path on sokrio.com (like <code>/blogs/old-post</code>). New address = a path, or a full https:// link. Live pages cannot be redirected. " + list.length + " redirect(s).</p>" +
      '<table><thead><tr><th style="width:40%">Old address</th><th style="width:34%">New address</th><th>Note</th><th></th></tr></thead><tbody>' + rows + "</tbody></table>" +
      '<div class="bar"><button class="btn sec" data-act="add" data-list="redirects">+ Add redirect</button></div>' +
      saveBar("redirects", "Save redirects") +
      '<p class="help">Saved for every kind of hosting: Vercel, Cloudflare/Netlify (<code>_redirects</code>) and cPanel (<code>.htaccess</code>). They work once the website runs on sokrio.com; the test address shows them too after about a minute.</p></div>';
  }

  function pageOf(path) { var ps = state.data.pages; for (var i = 0; i < ps.length; i++) if (ps[i].path === path) return ps[i]; return ps[0]; }
  function extras() {
    var p = pageOf(state.page);
    var opts = state.data.pages.map(function (x) {
      var n = x.faqs.length + x.videos.length;
      return '<option value="' + esc(x.path) + '"' + (x.path === p.path ? " selected" : "") + ">" + esc(x.pageName + " (" + x.path + ")") + (n ? " • " + x.faqs.length + " FAQ, " + x.videos.length + " video" : "") + "</option>";
    }).join("");
    var note = "";
    if (p.path === "/") note = '<div class="note">The Home page already shows ' + p.faqsInPage + " questions from <b>Website Content → FAQs</b>. They are already given to Google; edit them there. Questions added here appear in a second section further down.</div>";
    else if (p.faqsInPage) note = '<div class="note">This page already shows ' + p.faqsInPage + " questions written into its design. They are already given to Google. Questions added here appear in a separate section near the bottom of the page.</div>";
    var faqs = p.faqs.map(function (f, i) {
      return '<div class="item"><div class="item-h">Question ' + (i + 1) + "<span>" + moveBtns("faqs", i, p.faqs.length) + '<button class="btn del mini" data-act="del" data-list="faqs" data-i="' + i + '">Remove</button></span></div>' +
        '<label>Question</label><input data-f="q' + i + '" data-list="faqs" data-i="' + i + '" data-k="q" value="' + esc(f.q) + '" placeholder="e.g. Does the field app work offline?">' +
        '<label>Answer</label><textarea data-f="a' + i + '" data-list="faqs" data-i="' + i + '" data-k="a" placeholder="A clear 1–3 sentence answer.">' + esc(f.a) + "</textarea></div>";
    }).join("");
    var vids = p.videos.map(function (v, i) {
      return '<div class="item"><div class="item-h">Video ' + (i + 1) + "<span>" + moveBtns("videos", i, p.videos.length) + '<button class="btn del mini" data-act="del" data-list="videos" data-i="' + i + '">Remove</button></span></div>' +
        '<label>YouTube link</label><input data-f="vu' + i + '" data-list="videos" data-i="' + i + '" data-k="url" value="' + esc(v.url) + '" placeholder="https://www.youtube.com/watch?v=…">' +
        '<label>Title</label><input data-f="vt' + i + '" data-list="videos" data-i="' + i + '" data-k="title" value="' + esc(v.title) + '" placeholder="e.g. Taking an order in the Sokrio SR app">' +
        '<label>Short description</label><textarea data-f="vd' + i + '" data-list="videos" data-i="' + i + '" data-k="description" placeholder="One or two sentences about the video.">' + esc(v.description) + "</textarea>" +
        '<label>Date uploaded to YouTube</label><input type="date" data-f="vdt' + i + '" data-list="videos" data-i="' + i + '" data-k="uploadDate" value="' + esc(v.uploadDate) + '" style="max-width:220px"></div>';
    }).join("");
    return '<div class="xs-card"><h3>FAQs & videos on a page</h3><p class="sub">Questions and YouTube videos shown on the page you choose. Google also gets them as structured data (FAQ and video results; AI answers often quote FAQs).</p>' +
      '<label>Page</label><select data-act="page">' + opts + "</select></div>" +
      '<div class="xs-grid"><div class="xs-card"><h3>Questions & answers</h3>' + note +
      '<label>Section title</label><input data-f="faqTitle" data-k="faqTitle" value="' + esc(p.faqTitle) + '" placeholder="Frequently asked questions">' +
      (faqs || '<p class="help">No questions on this page yet.</p>') +
      '<div class="bar"><button class="btn sec" data-act="add" data-list="faqs">+ Add question</button></div></div>' +
      '<div class="xs-card"><h3>Videos</h3><p class="sub">Shown as thumbnails; the video plays on the page when clicked.</p>' +
      '<label>Section title</label><input data-f="videoTitle" data-k="videoTitle" value="' + esc(p.videoTitle) + '" placeholder="Watch Sokrio in action">' +
      (vids || '<p class="help">No videos on this page yet.</p>') +
      '<div class="bar"><button class="btn sec" data-act="add" data-list="videos">+ Add video</button></div></div></div>' +
      '<div class="xs-card" style="padding:16px 24px">' + saveBar("extras", "Save " + esc(p.pageName)) + "</div>";
  }
  function moveBtns(list, i, n) {
    return (i > 0 ? '<button class="btn sec mini" title="Move up" data-act="up" data-list="' + list + '" data-i="' + i + '">↑</button>' : "") +
      (i < n - 1 ? '<button class="btn sec mini" title="Move down" data-act="down" data-list="' + list + '" data-i="' + i + '">↓</button>' : "");
  }

  function glossary() {
    var g = state.data.glossary, q = state.gq.toLowerCase();
    var items = g.terms.map(function (t, i) {
      if (q && (t.term + " " + t.definition).toLowerCase().indexOf(q) < 0) return "";
      return '<div class="item"><div class="item-h">' + esc(t.term || "New term") + '<span><button class="btn del mini" data-act="del" data-list="terms" data-i="' + i + '">Remove</button></span></div>' +
        '<label>Term</label><input data-f="t' + i + '" data-list="terms" data-i="' + i + '" data-k="term" value="' + esc(t.term) + '" placeholder="e.g. Strike rate">' +
        '<label>Meaning</label><textarea data-f="d' + i + '" data-list="terms" data-i="' + i + '" data-k="definition" placeholder="Plain words, 1–3 sentences.">' + esc(t.definition) + "</textarea></div>";
    }).join("");
    return '<div class="xs-grid"><div class="xs-card"><h3>Glossary – ' + g.terms.length + ' terms</h3><p class="sub">The page <a href="/glossary" target="_blank">sokrio.com/glossary</a> lists these terms A–Z. Each term gets its own link (e.g. <code>/glossary#term-strike-rate</code>) that blog posts can point to. Terms are sorted A–Z when saved.</p>' +
      '<input data-f="gq" data-act="search" value="' + esc(state.gq) + '" placeholder="Search terms…">' +
      '<div class="bar" style="margin-top:12px"><button class="btn sec" data-act="add" data-list="terms">+ Add term</button></div>' +
      (items || '<p class="help">No terms match.</p>') + "</div>" +
      '<div><div class="xs-card"><h3>Page text</h3>' +
      '<label>Page heading</label><input data-f="gtitle" data-k="gl-title" value="' + esc(g.title) + '" placeholder="Glossary of distribution and field sales terms">' +
      '<label>Introduction</label><textarea data-f="gintro" data-k="gl-intro" placeholder="Plain-language meanings of the words used in sales, distribution and retail execution…">' + esc(g.intro) + "</textarea>" +
      '<p class="help">Title and description for Google: Page-by-Page SEO → Glossary.</p>' + saveBar("glossary", "Save glossary") + "</div></div></div>";
  }

  // ---------- editing
  function listOf(name) {
    if (name === "redirects") return state.data.redirects;
    if (name === "terms") return state.data.glossary.terms;
    return pageOf(state.page)[name];
  }
  function onInput(e) {
    var el = e.target;
    if (!el || !state.data) return;
    if (el.getAttribute("data-act") === "page") { state.page = el.value; state.msg.extras = null; render(); return; }
    if (el.getAttribute("data-act") === "search") { state.gq = el.value; render(); return; }
    var k = el.getAttribute("data-k");
    if (!k) { var f = el.getAttribute("data-f"); if (state.active === "tracking" && f) state.data.tracking[f] = el.value; return; }
    var list = el.getAttribute("data-list");
    if (list) { listOf(list)[+el.getAttribute("data-i")][k] = el.value; return; }
    if (k === "faqTitle" || k === "videoTitle") pageOf(state.page)[k] = el.value;
    else if (k === "gl-title") state.data.glossary.title = el.value;
    else if (k === "gl-intro") state.data.glossary.intro = el.value;
  }
  function onClick(e) {
    var b = e.target.closest ? e.target.closest("button[data-act]") : null;
    if (!b) return;
    e.preventDefault();
    var act = b.getAttribute("data-act"), name = b.getAttribute("data-list"), i = +b.getAttribute("data-i");
    if (act === "save") return save(b.getAttribute("data-key"));
    var list = name && listOf(name);
    if (act === "add") {
      var blank = name === "redirects" ? { from: "", to: "", note: "" } : name === "faqs" ? { q: "", a: "" } : name === "videos" ? { url: "", title: "", description: "", uploadDate: "" } : { term: "", definition: "" };
      if (name === "terms") { list.unshift(blank); state.gq = ""; } else list.push(blank);
    } else if (act === "del") {
      var x = list[i];
      var filled = x && Object.keys(x).some(function (k) { return String(x[k] || "").trim(); });
      if (filled && !confirm("Remove this item? It is only removed from the website when you save.")) return;
      list.splice(i, 1);
    } else if (act === "up" && i > 0) { list.splice(i - 1, 0, list.splice(i, 1)[0]); }
    else if (act === "down" && i < list.length - 1) { list.splice(i + 1, 0, list.splice(i, 1)[0]); }
    render();
  }
  function save(key) {
    if (state.saving) return;
    var d = state.data, body;
    if (key === "tracking") body = { section: "tracking", ga4Id: d.tracking.ga4Id, googleVerification: d.tracking.googleVerification, bingVerification: d.tracking.bingVerification };
    else if (key === "redirects") body = { section: "redirects", redirects: d.redirects };
    else if (key === "extras") { var p = pageOf(state.page); body = { section: "page", path: p.path, faqTitle: p.faqTitle, videoTitle: p.videoTitle, faqs: p.faqs, videos: p.videos }; }
    else body = { section: "glossary", title: d.glossary.title, intro: d.glossary.intro, terms: d.glossary.terms };
    state.saving = key; state.msg[key] = null; render();
    api("PUT", body).then(function (r) {
      state.saving = null;
      state.data = r;
      state.msg[key] = { ok: (r.message || "Saved.") + (r.warnings && r.warnings.length ? " (" + r.warnings.length + " tag(s) kept as they were)" : "") };
      render();
    }).catch(function (err) { state.saving = null; state.msg[key] = { err: err.message }; render(); });
  }
})();
