/*
 * FAQ and video sections set in Admin -> SEO -> FAQs & Videos.
 *  - New design pages (Home, DMS, Executive Intelligence, Radar, Glossary): the section is already in the page HTML;
 *    this script only turns a video thumbnail into the YouTube player when it is clicked.
 *  - Older pages (Next.js: Features, Pricing, ...): the section is added above the footer from /seo-extras.json
 *    (written by the admin), after the page has started, and again after moving between pages.
 */
(function () {
  if (window.__sokrioExtras) return;
  window.__sokrioExtras = true;

  // click a video thumbnail -> play it here (youtube-nocookie: no cookies until it plays)
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a.sx-vid[data-yt]") : null;
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (a.classList.contains("on")) return;
    a.classList.add("on");
    var id = a.getAttribute("data-yt").replace(/[^A-Za-z0-9_-]/g, "");
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    f.title = (a.querySelector("b") || {}).textContent || "Video";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    var box = a.querySelector(".sx-play");
    box.innerHTML = "";
    box.appendChild(f);
    try { if (typeof window.gtag === "function") window.gtag("event", "video_start", { video_title: f.title, video_provider: "youtube" }); } catch (err) {}
  });

  // older (Next.js) pages
  var footer = function () { return document.getElementById("footer"); };
  if (!footer() || document.querySelector("[data-sx]")) return;
  var data = null, shownFor = null, node = null;
  var path = function () { var p = location.pathname.replace(/\/index\.html$/, ""); return p.length > 1 ? p.replace(/\/+$/, "") : "/"; };
  function render() {
    if (!data) return;
    var p = path(), f = footer();
    if (p === shownFor && node && node.isConnected) return;
    if (node && node.parentNode) node.parentNode.removeChild(node);
    node = null; shownFor = p;
    if (!data[p] || !f || !f.parentNode) return;
    node = document.createElement("div");
    node.setAttribute("data-sx-dyn", "1");
    node.innerHTML = data[p];
    f.parentNode.insertBefore(node, f);
  }
  fetch("/seo-extras.json", { credentials: "same-origin" })
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (d) { data = d || {}; render(); setInterval(render, 600); })
    .catch(function () {});
})();
