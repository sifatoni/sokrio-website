/*
 * Notices & Banners on the public pages. Staff add them in the admin (Notices & Banners);
 * the active ones are in /api/v1/notices.json. One small card at the bottom right, newest first;
 * closing it hides that notice for this visitor until it is edited.
 */
(function () {
  var KEY = "sokrio_notices_closed", closed = [];
  try { closed = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* private mode */ }
  var COLOR = { INFO: "#0EA5E9", WARNING: "#F59E0B", URGENT: "#EF4444", FEATURE: "#8B5CF6" };
  var stamp = function (n) { return n.id + "|" + n.updatedAt; };

  // keep only simple text formatting from the editor
  var OK = { P: "p", BR: "br", STRONG: "strong", B: "strong", EM: "em", I: "em", U: "u", S: "s", UL: "ul", OL: "ol", LI: "li", A: "a", H1: "strong", H2: "strong", H3: "strong" };
  function copy(from, to) {
    from.childNodes.forEach(function (n) {
      if (n.nodeType === 3) return void to.appendChild(document.createTextNode(n.nodeValue));
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.tagName)) return;
      var tag = OK[n.tagName];
      if (!tag) return copy(n, to);
      var el = document.createElement(tag);
      if (tag === "a") { var h = n.getAttribute("href") || ""; if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(h)) { el.href = h; el.rel = "noopener"; } }
      copy(n, el); to.appendChild(el);
    });
  }

  function show(list) {
    var n = list[0]; if (!n) return;
    var box = document.createElement("section");
    box.className = "sk-notice"; box.setAttribute("aria-label", "Notice");
    box.style.setProperty("--c", COLOR[n.type] || COLOR.INFO);
    var h = document.createElement("strong"); h.className = "sk-notice-t"; h.textContent = n.title;
    var b = document.createElement("div"); b.className = "sk-notice-b";
    copy(new DOMParser().parseFromString(n.content || "", "text/html").body, b);
    var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", "Close notice"); x.textContent = "\u00d7";
    x.onclick = function () {
      closed.push(stamp(n)); try { localStorage.setItem(KEY, JSON.stringify(closed.slice(-50))); } catch (e) { /* private mode */ }
      box.remove(); show(list.slice(1));
    };
    box.append(h, b, x); document.body.appendChild(box);
  }

  fetch(window.SOKRIO_COPY ? "/api/v1/notices" : "/api/v1/notices.json").then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    var list = (d.notices || []).filter(function (n) { return closed.indexOf(stamp(n)) < 0 && (!n.expiresAt || new Date(n.expiresAt) > new Date()); });
    if (!list.length) return;
    var css = document.createElement("style");
    css.textContent = ".sk-notice{position:fixed;right:20px;bottom:20px;z-index:60;width:360px;max-width:calc(100vw - 32px);max-height:50vh;overflow:auto;box-sizing:border-box;padding:16px 44px 16px 18px;border-radius:12px;background:#fff;color:#1e293b;border:1px solid #e2e8f0;border-left:4px solid var(--c);box-shadow:0 12px 36px rgba(15,23,42,.18);font-size:14px;line-height:1.55;text-align:left}" +
      ".sk-notice-t{display:block;font-size:15px;color:#0f172a}.sk-notice-b>*{margin:6px 0 0}.sk-notice-b ul,.sk-notice-b ol{padding-left:20px}.sk-notice-b ul{list-style:disc}.sk-notice-b ol{list-style:decimal}.sk-notice-b a{color:#0369a1;text-decoration:underline}" +
      ".sk-notice>button{position:absolute;top:6px;right:6px;width:36px;height:36px;border:0;background:none;color:#475569;font-size:22px;line-height:1;cursor:pointer;border-radius:8px}.sk-notice>button:hover{background:#f1f5f9}" +
      "@media(max-width:640px){.sk-notice{right:16px;left:16px;bottom:84px;width:auto}}";
    document.head.appendChild(css);
    show(list);
  }).catch(function () { /* no notices */ });
})();
