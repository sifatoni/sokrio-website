/*
 * Portable mode for the sokrio.com copy.
 * Loaded first on every page. It lets the copy run on ANY static host (any domain, no server code):
 *   - Data the site reads from its API (/api/v1/...) is served from the saved JSON files in /api/.
 *   - Next.js page-to-page navigation data is served from the saved __rsc.txt files.
 *   - Optimised-image URLs (/_next/image?url=...) are pointed at the original image files.
 *
 * SETTINGS (edit here):
 *   apiOrigin  Where forms are sent (contact, newsletter, admin login).
 *              ""  = forms are not connected: they show the message below instead of sending.
 *              Put your backend address here once it runs and allows this domain (CORS),
 *              for example "https://api.yourdomain.com". Use "https://sokrio.com" only if that
 *              server is told to accept requests from the new domain.
 *   offlineFormMessage  What a form says while apiOrigin is empty.
 */
(function () {
  var SETTINGS = {
    // the /admin screens talk to this (the admin backend in api/cms.js, a Vercel function).
    // "" = admin not connected (on a host without that function, e.g. plain static hosting).
    cmsApi: "/api/cms",
    apiOrigin: "",
    offlineFormMessage: "This form is not connected yet. Please email info@sokrio.com or call +880 1896-270280."
  };
  SETTINGS.misses = [];   // anything this copy could not serve (for checking the copy)
  SETTINGS.errors = [];   // script errors on this page (for checking the copy)
  window.SOKRIO_COPY = SETTINGS;
  window.addEventListener("error", function (e) { SETTINGS.errors.push(String(e.message || (e.target && (e.target.src || e.target.href)) || e)); }, true);
  window.addEventListener("unhandledrejection", function (e) { SETTINGS.errors.push("promise: " + String(e.reason && e.reason.message || e.reason)); });

  var realFetch = window.fetch.bind(window);

  // A Response made here has an empty .url; Next.js reads it, so report the URL that was asked for.
  function respond(body, status, type, url) {
    var r = new Response(body, { status: status, headers: { "Content-Type": type } });
    try { Object.defineProperty(r, "url", { value: url }); } catch (e) {}
    return r;
  }
  var CUR_URL = "";
  function json(body, status) { return respond(JSON.stringify(body), status, "application/json", CUR_URL); }
  function toUrl(u) { try { return new URL(u, location.href); } catch (e) { return null; } }
  function isSokrioOrSelf(x) { return x.origin === location.origin || /(^|\.)sokrio\.com$/.test(x.hostname); }
  function safeQuery(q) { return decodeURIComponent(q).replace(/[^A-Za-z0-9=&._,-]/g, "_"); }
  function apiFile(x) {
    var p = x.pathname.replace(/\/$/, "");
    var q = x.search.replace(/^\?/, "");
    return p + (q ? "@" + safeQuery(q) : "") + ".json";
  }
  function pageDir(pathname) {
    var p = pathname.replace(/\/index\.html$/, "").replace(/\/$/, "");
    return p;
  }
  // pages in the new design are plain HTML (not Next.js), so they have no navigation data
  var NO_RSC = /^\/(dms|executive-intelligence|sokrio-radar|glossary)?$/;
  function header(h, name) {
    if (!h) return null;
    if (typeof h.get === "function") return h.get(name);
    for (var k in h) if (k.toLowerCase() === name.toLowerCase()) return h[k];
    return null;
  }

  // Google Analytics: that a form was sent, never what was written in it (shown in Admin -> Analytics)
  function count(name, more) { try { if (typeof window.gtag === "function") window.gtag("event", name, more || {}); } catch (e) {} }

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || String(input);
    var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    var x = toUrl(url);
    if (!x || !isSokrioOrSelf(x)) return realFetch(input, init);
    var asked = x.href; CUR_URL = asked;
    var hdrs = (init && init.headers) || (input && input.headers);

    // Next.js navigation data (React Server Components payload)
    if (method === "GET" && (x.searchParams.has("_rsc") || header(hdrs, "RSC"))) {
      // No data (a new-design page, or a page saved without it): answer "not navigation data",
      // so Next.js quietly loads the page normally instead of logging an error.
      var plain = function () { return respond("", 200, "text/html", asked); };
      if (NO_RSC.test(pageDir(x.pathname) || "/")) return Promise.resolve(plain());
      var file = pageDir(x.pathname) + "/__rsc.txt";
      return realFetch(file, { credentials: "same-origin" }).then(function (r) {
        if (!r.ok) { SETTINGS.misses.push("rsc " + x.pathname); return plain(); }
        return r.text().then(function (t) { return respond(t, 200, "text/x-component", asked); });
      });
    }

    if (!/^\/(admin\/)?api\//.test(x.pathname)) return realFetch(input, init);

    // admin screens: everything goes to the admin backend (login, lists, saving)
    if (SETTINGS.cmsApi && /^\/admin(\/|$)/.test(location.pathname) && /^\/api\/v1\//.test(x.pathname)) {
      var opts = {}; for (var k in (init || {})) opts[k] = init[k];
      opts.credentials = "same-origin";
      return realFetch(SETTINGS.cmsApi + x.pathname.replace(/^\/api/, "") + x.search, opts);
    }

    // a blog post / job / case study added in the admin after this copy was made uses the page of an older one
    // (see vercel.json): load the data of the address actually opened
    var here = location.pathname.replace(/\/$/, "").split("/");
    if (method === "GET" && here.length === 3) {   // reading only: "upload-resume" and "apply" look like a job address too
      var map = { blogs: /^(\/api\/v1\/posts\/public\/)[^\/]+$/, careers: /^(\/api\/v1\/jobs\/)[^\/]+$/, results: /^(\/api\/v1\/content\/case-studies\/)[^\/]+$/ };
      if (map[here[1]] && map[here[1]].test(x.pathname)) {
        x = toUrl(x.pathname.replace(map[here[1]], "$1" + here[2]) + x.search);
        // ... and give the browser tab that item's own title and description
        return realFetch(apiFile(x), { credentials: "same-origin" }).then(function (r) {
          if (!r.ok) return json({ success: false, message: "Not found" }, 404);
          return r.text().then(function (t) {
            try {
              var own = document.querySelector('link[rel="canonical"]');
              if (own && own.href.slice(-here.join("/").length) === here.join("/")) return respond(t, 200, "application/json", asked);   // this page is already the item's own
              var d = JSON.parse(t), it = d.post || d.job || d.caseStudy || {};
              var name = it.metaTitle || it.title || it.metric;
              if (name) document.title = it.metaTitle ? name : name + (here[1] === "careers" ? " | Sokrio Careers" : " - Sokrio");
              var desc = it.metaDescription || it.subtitle;
              var m = document.querySelector('meta[name="description"]');
              if (desc && m) m.setAttribute("content", desc);
            } catch (e) { /* keep the page's own title */ }
            return respond(t, 200, "application/json", asked);
          });
        });
      }
    }

    if (method === "GET" || method === "HEAD") {
      // if a backend is connected, admin data comes live from it
      if (SETTINGS.apiOrigin && /^\/api\/v1\/(admin|auth)\b/.test(x.pathname)) {
        return realFetch(SETTINGS.apiOrigin.replace(/\/$/, "") + x.pathname + x.search, init);
      }
      var f = apiFile(x);
      return realFetch(f, { credentials: "same-origin" }).then(function (r) {
        if (r.ok) return r.text().then(function (t) { return respond(t, 200, "application/json", asked); });
        // the live site answered "not found" here too: replay its exact answer
        return realFetch(f.replace(/\.json$/, ".404.json"), { credentials: "same-origin" }).then(function (r2) {
          if (r2.ok) return r2.text().then(function (t) { return respond(t, 404, "application/json", asked); });
          SETTINGS.misses.push("api " + x.pathname + x.search);
          return json({ success: false, message: "Not saved in this copy" }, 404);
        });
      });
    }

    // page-view analytics: nothing to record on a copy
    if (/^\/api\/v1\/analytics/.test(x.pathname) && !SETTINGS.apiOrigin) return Promise.resolve(json({ success: true }, 200));

    // Contact page form: emailed by the site's own backend (api/cms.js)
    if (SETTINGS.cmsApi && !SETTINGS.apiOrigin && method === "POST" && x.pathname === "/api/v1/content/contact") {
      var o = {}; for (var k2 in (init || {})) o[k2] = init[k2];
      o.credentials = "same-origin";
      return realFetch(SETTINGS.cmsApi + "/v1/content/contact", o).then(function (r) {
        // Google Analytics (Admin -> SEO -> Analytics): count a sent enquiry as a lead
        if (r.ok) count("generate_lead", { form_name: "contact" });
        return r;
      });
    }

    // Newsletter box: emailed by the site's own backend (api/cms.js)
    if (SETTINGS.cmsApi && !SETTINGS.apiOrigin && method === "POST" && x.pathname === "/api/v1/newsletter/subscribe") {
      return realFetch(SETTINGS.cmsApi + "/v1/newsletter/subscribe", { method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" }, body: init && init.body }).then(function (r) { if (r.ok) count("newsletter_signup"); return r; });
    }

    // Job application: the page first "uploads" the CV, then sends the details. The CV is kept in this
    // page until the details come, then both go to the backend in one request and are emailed (not stored).
    if (SETTINGS.cmsApi && !SETTINGS.apiOrigin && method === "POST" && x.pathname === "/api/v1/jobs/upload-resume") {
      var cv = init && init.body && typeof init.body.get === "function" ? init.body.get("file") : null;
      var key = "cv-" + Date.now();
      window.__sokrioCv = { key: key, file: cv };
      return Promise.resolve(json({ success: true, url: key }, 200));
    }
    var applyM = /^\/api\/v1\/jobs\/([^/]+)\/apply$/.exec(x.pathname);
    if (SETTINGS.cmsApi && !SETTINGS.apiOrigin && method === "POST" && applyM) {
      var a = {}; try { a = JSON.parse((init && init.body) || "{}"); } catch (e) { /* empty */ }
      var held = window.__sokrioCv && window.__sokrioCv.key === a.resumeUrl ? window.__sokrioCv.file : null;
      if (a.resumeUrl && !held) {   // never send an application that has lost its CV
        return Promise.resolve(json({ success: false, message: "Your CV could not be attached. Please choose the file again and resend." }, 400));
      }
      if (held && held.size > 4 * 1024 * 1024) {
        return Promise.resolve(json({ success: false, message: "Your CV file is too big (max 4 MB). Please upload a smaller file." }, 413));
      }
      var jobId = decodeURIComponent(applyM[1]);
      var h1 = document.querySelector("h1");
      return realFetch(apiFile(new URL("/api/v1/jobs/" + encodeURIComponent(jobId), location.origin)), { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
        .then(function (d) {
          var fd = new FormData();
          fd.append("jobId", jobId);
          fd.append("jobTitle", (d && (d.job || d.data || {}).title) || (h1 ? h1.textContent.trim() : ""));
          ["name", "email", "phone", "coverLetter"].forEach(function (k) { fd.append(k, a[k] || ""); });
          if (held) fd.append("cv", held, held.name);
          return realFetch(SETTINGS.cmsApi + "/v1/jobs/apply", { method: "POST", credentials: "same-origin", body: fd });
        })
        .then(function (r) { if (r.ok) { window.__sokrioCv = null; count("job_application"); } return r; });
    }

    // forms and login
    if (SETTINGS.apiOrigin) return realFetch(SETTINGS.apiOrigin.replace(/\/$/, "") + x.pathname + x.search, init);
    return Promise.resolve(json({ success: false, message: SETTINGS.offlineFormMessage }, 503));
  };

  // admin: light or dark (saved on this device, dark unless chosen) before the first paint,
  // and each table cell's column name in data-label (on phones the rows are shown as cards)
  if (/^\/admin(\/|$)/.test(location.pathname)) {
    var root = document.documentElement, theme = "dark";
    try { if (localStorage.getItem("sokrio_cms_theme") === "light") theme = "light"; } catch (e) {}
    root.setAttribute("data-theme", theme);
    var labelCells = function () {
      Array.prototype.forEach.call(document.querySelectorAll(".admin-table,.sk-cards"), function (t) {
        var heads = Array.prototype.map.call(t.querySelectorAll("thead th"), function (h) { return h.textContent.trim(); });
        Array.prototype.forEach.call(t.querySelectorAll("tbody tr"), function (r) {
          Array.prototype.forEach.call(r.children, function (c, i) {
            var l = c.colSpan > 1 ? "" : heads[i] || "";
            if (c.getAttribute("data-label") !== l) c.setAttribute("data-label", l);
          });
        });
      });
    };
    var waiting = false;
    new MutationObserver(function () {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(function () { waiting = false; labelCells(); });
    }).observe(root, { childList: true, subtree: true });
  }

  // admin blog editor: "Image" and "Table" buttons (assets/admin-editor.js), added after the page has started
  if (SETTINGS.cmsApi && /^\/admin(\/|$)/.test(location.pathname)) {
    var addEditorTools = function () {
      setTimeout(function () { var s = document.createElement("script"); s.src = "/assets/admin-editor.js?v=1"; document.body.appendChild(s); }, 300);
    };
    if (document.readyState === "complete") addEditorTools(); else window.addEventListener("load", addEditorTools);
    // Admin -> SEO: the extra tabs (Analytics, Redirects, FAQs & Videos, Glossary)
    var addSeoTabs = function () {
      setTimeout(function () { var s = document.createElement("script"); s.src = "/assets/admin-seo-extra.js?v=1"; document.body.appendChild(s); }, 300);
    };
    if (document.readyState === "complete") addSeoTabs(); else window.addEventListener("load", addSeoTabs);
  } else {
    // FAQ / video sections set in Admin -> SEO -> FAQs & Videos (assets/seo-extras.js)
    var addExtras = function () { var s = document.createElement("script"); s.src = "/assets/seo-extras.js?v=1"; s.defer = true; document.body.appendChild(s); };
    if (document.readyState === "complete") addExtras(); else window.addEventListener("load", addExtras);
    // Notices & Banners from the admin (assets/notices.js)
    var addNotices = function () { var s = document.createElement("script"); s.src = "/assets/notices.js?v=1"; s.defer = true; document.body.appendChild(s); };
    if (document.readyState === "complete") addNotices(); else window.addEventListener("load", addNotices);
  }

  // /_next/image?url=<file>&w=..&q=..  ->  <file>   (images rendered after page load)
  function fixImg(el) {
    ["src", "srcset"].forEach(function (a) {
      var v = el.getAttribute(a);
      if (v && v.indexOf("/_next/image?") !== -1) {
        el.setAttribute(a, v.replace(/\/_next\/image\?url=([^&\s,]+)(?:&|&amp;)w=\d+(?:&|&amp;)q=\d+/g, function (_, u) { return decodeURIComponent(u); }));
      }
    });
  }
  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.tagName === "IMG" || root.tagName === "SOURCE") fixImg(root);
    var list = root.querySelectorAll ? root.querySelectorAll("img[src*='/_next/image'],img[srcset*='/_next/image'],source[srcset*='/_next/image']") : [];
    for (var i = 0; i < list.length; i++) fixImg(list[i]);
  }
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      if (m.type === "attributes") fixImg(m.target);
      else m.addedNodes.forEach(scan);
    });
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset"] });
})();
