/*
 * "Other Services" menu for the pages that still use the old design
 * (Features, Use Cases, Pricing, Results, Blogs, Careers, Contact, policies, 404).
 * Adds Sokrio DMS, Executive Intelligence and Sokrio Radar after "Pricing",
 * in the desktop header and in the mobile menu. Added by tools/newdesign.py.
 * To change the items, edit ITEMS below.
 */
(function () {
  var ITEMS = [
    { href: "/dms", name: "Sokrio DMS", text: "Field sales, orders, delivery and stock in one system.", color: "#2c6fb8,#5aa9e6" },
    { href: "/executive-intelligence", name: "Executive Intelligence", text: "Turn DMS / ERP data into clear decisions.", color: "#1a8b97,#3fd6cb", isNew: true },
    { href: "/sokrio-radar", name: "Sokrio Radar", text: "Hear what people say about your brand.", color: "#006DA7,#00B1C9", isNew: true }
  ];
  var CSS =
    ".sk-os{position:relative;display:inline-flex}" +
    ".sk-os>button{background:none;border:0;cursor:pointer;display:inline-flex;align-items:center;gap:5px}" +
    ".sk-os>button svg{width:10px;height:10px;transition:transform .2s}" +
    ".sk-os.open>button svg{transform:rotate(180deg)}" +
    ".sk-os-menu{position:absolute;top:calc(100% + 14px);left:50%;transform:translate(-50%,6px);width:340px;padding:8px;border-radius:16px;" +
    "background:#181b1f;border:1px solid rgba(255,255,255,.1);box-shadow:0 24px 60px -20px rgba(0,0,0,.6);" +
    "opacity:0;visibility:hidden;transition:opacity .18s,transform .18s,visibility .18s;z-index:1000;text-align:left}" +
    ".sk-os.open .sk-os-menu{opacity:1;visibility:visible;transform:translate(-50%,0)}" +
    ".sk-os-menu a{display:flex;gap:12px;align-items:center;padding:10px;border-radius:12px;color:#fff;text-decoration:none}" +
    ".sk-os-menu a:hover{background:rgba(255,255,255,.07)}" +
    ".sk-os-menu i{flex:none;width:38px;height:38px;border-radius:11px;display:block}" +
    ".sk-os-menu b{display:block;font:600 14px/1.3 Inter,Roboto,sans-serif}" +
    ".sk-os-menu small{display:block;font:400 12px/1.35 Inter,Roboto,sans-serif;color:rgba(255,255,255,.62)}" +
    ".sk-os-menu em{font-style:normal;font:700 9.5px Inter,sans-serif;letter-spacing:.08em;color:#3fd6cb;background:rgba(63,214,203,.14);padding:2px 6px;border-radius:5px;margin-left:7px;vertical-align:2px}" +
    "[data-theme=light] .sk-os-menu{background:#fff;border-color:rgba(0,0,0,.08);box-shadow:0 24px 60px -24px rgba(0,0,0,.35)}" +
    "[data-theme=light] .sk-os-menu a{color:#111}" +
    "[data-theme=light] .sk-os-menu a:hover{background:rgba(0,0,0,.05)}" +
    "[data-theme=light] .sk-os-menu small{color:rgba(0,0,0,.6)}" +
    ".sk-os-label{display:block;padding:14px 4px 4px;font:700 11px Inter,sans-serif;letter-spacing:.12em;opacity:.55}" +
    // open mobile menu: solid background, so the page text behind it does not show through between the links
    ".mobile-nav-drawer{background-color:rgb(49,49,49)!important}" +
    "[data-theme=light] .mobile-nav-drawer{background-color:#fff!important}";

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  function desktop() {
    var nav = document.querySelector("nav.nav-capsule");
    if (!nav || nav.querySelector(".sk-os")) return;
    var pricing = nav.querySelector('a[href="/pricing"]');
    if (!pricing) return;
    var wrap = el("div", "sk-os");
    var btn = el("button", pricing.className.replace(/\bis-active\b/, "").trim(),
      'Other Services <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    btn.type = "button"; btn.setAttribute("aria-haspopup", "true"); btn.setAttribute("aria-expanded", "false");
    var menu = el("div", "sk-os-menu"); menu.setAttribute("role", "menu");
    ITEMS.forEach(function (it) {
      var a = el("a", "", '<i style="background:linear-gradient(145deg,' + it.color + ')"></i><span><b>' + it.name + (it.isNew ? "<em>NEW</em>" : "") + "</b><small>" + it.text + "</small></span>");
      a.href = it.href; a.setAttribute("role", "menuitem"); menu.appendChild(a);
    });
    wrap.appendChild(btn); wrap.appendChild(menu);
    pricing.insertAdjacentElement("afterend", wrap);
    function set(o) { wrap.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); }
    btn.addEventListener("click", function (e) { e.stopPropagation(); set(!wrap.classList.contains("open")); });
    wrap.addEventListener("mouseenter", function () { if (matchMedia("(hover:hover)").matches) set(true); });
    wrap.addEventListener("mouseleave", function () { set(false); });
    document.addEventListener("click", function () { set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  }

  function mobile() {
    var list = document.querySelector(".mobile-nav-links");
    if (!list || list.querySelector(".sk-os-m")) return;
    var pricing = list.querySelector('a[href="/pricing"]');
    if (!pricing) return;
    var cls = pricing.className.replace(/\bis-active\b/, "").trim();
    var after = pricing;
    ITEMS.forEach(function (it) {
      var a = el("a", cls + " sk-os-m", it.name); a.href = it.href;
      after.insertAdjacentElement("afterend", a); after = a;
    });
  }

  function run() { desktop(); mobile(); }
  // The header is drawn by React. Changing it before React has taken it over ("hydration") makes React
  // throw errors #418/#423 and redraw the whole page, so wait until React owns the header first.
  function hydrated() {
    var h = document.querySelector("header");
    if (!h) return true;                       // no header: nothing to wait for
    for (var k in h) if (k.indexOf("__reactProps") === 0) return true;
    return false;
  }
  function start() {
    var st = el("style"); st.textContent = CSS; document.head.appendChild(st);
    run();
    // put the items back if React redraws the header, and add them when the mobile menu opens
    new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  }
  var tries = 0;
  (function wait() {
    if ((document.readyState === "complete" && hydrated()) || ++tries > 100) setTimeout(start, 200);
    else setTimeout(wait, 100);
  })();
})();
