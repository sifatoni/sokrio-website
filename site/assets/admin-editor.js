/*
 * Admin blog editor: adds "Image" and "Table" buttons next to Bold / Italic / H2 / H3 / List.
 * They write short codes into the article; the admin backend (api/_cms/rich.js) turns them into a real
 * image or table on the website when the post is saved:
 *   [image src="/uploads/x.webp" width="60%" align="center" alt="..." caption="..."]
 *   [table] / | a | b | / [/table]
 * Loaded by portable.js on /admin pages.
 */
(function () {
  if (window.__skEditorTools) return;
  window.__skEditorTools = true;

  var CSS = [
    ".sk-ov{position:fixed;inset:0;z-index:10000;background:rgba(3,6,12,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,-apple-system,'Segoe UI',Roboto,sans-serif}",
    ".sk-dlg{background:#111827;color:#e5e7eb;border:1px solid rgba(255,255,255,.12);border-radius:12px;width:min(760px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.5)}",
    ".sk-dlg.sk-small{width:min(420px,100%)}",
    ".sk-hd{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,.08);font-weight:600;font-size:15px}",
    ".sk-x{background:none;border:0;color:#9ca3af;font-size:22px;line-height:1;cursor:pointer;padding:2px 6px}",
    ".sk-bd{padding:16px 18px;overflow:auto;display:grid;gap:14px}",
    ".sk-ft{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid rgba(255,255,255,.08)}",
    ".sk-lbl{font-size:12px;font-weight:600;color:#9ca3af;margin-bottom:6px;display:block}",
    ".sk-in{width:100%;box-sizing:border-box;background:#0b0f18;border:1px solid rgba(255,255,255,.12);border-radius:6px;color:#e5e7eb;padding:8px 10px;font-size:13px;font-family:inherit}",
    ".sk-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}",
    ".sk-seg{display:inline-flex;border:1px solid rgba(255,255,255,.14);border-radius:6px;overflow:hidden}",
    ".sk-seg button{background:transparent;border:0;color:#d1d5db;padding:6px 12px;font-size:13px;cursor:pointer;font-family:inherit}",
    ".sk-seg button+button{border-left:1px solid rgba(255,255,255,.14)}",
    ".sk-seg button.on{background:#4f46e5;color:#fff}",
    ".sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;max-height:260px;overflow:auto;padding:2px}",
    ".sk-tile{background:#0b0f18;border:2px solid transparent;border-radius:8px;padding:4px;cursor:pointer;text-align:left;color:#9ca3af;font-size:11px;font-family:inherit;min-width:0}",
    ".sk-tile img{width:100%;height:72px;object-fit:contain;display:block;background:repeating-conic-gradient(#1f2937 0 25%,#111827 0 50%) 0 0/12px 12px;border-radius:4px}",
    ".sk-tile span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}",
    ".sk-tile.on{border-color:#4f46e5}",
    ".sk-prev{background:#0b0f18;border:1px dashed rgba(255,255,255,.14);border-radius:8px;padding:12px;min-height:60px;overflow:hidden}",
    ".sk-prev figure{margin:0 auto}.sk-prev img{width:100%;height:auto;display:block;border-radius:6px}",
    ".sk-prev figcaption{font-size:12px;color:#9ca3af;text-align:center;margin-top:6px}",
    ".sk-note{font-size:12px;color:#9ca3af;line-height:1.5}",
    ".sk-err{font-size:12px;color:#f87171}",
    ".sk-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}",
    "@media (max-width:560px){.sk-two{grid-template-columns:1fr}}"
  ].join("");

  function el(tag, props, kids) {
    var e = document.createElement(tag);
    for (var k in props || {}) {
      if (k === "style") e.setAttribute("style", props[k]);
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), props[k]);
      else if (k === "html") e.innerHTML = props[k];
      else e[k] = props[k];
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function q(s) { return String(s == null ? "" : s).replace(/"/g, "'").replace(/[\[\]]/g, ""); }

  function api(path, opts) {
    opts = opts || {};
    var h = opts.headers || {};
    var t = null; try { t = localStorage.getItem("sokrio_admin_token"); } catch (e) {}
    if (t) h.Authorization = "Bearer " + t;
    opts.headers = h;
    return fetch("/api/v1" + path, opts).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || d.success === false) throw new Error(d.message || ("Error " + r.status)); return d; }); });
  }

  function editorEl() { return document.querySelector(".ProseMirror"); }
  function editor() { var e = editorEl(); return e && e.editor; }

  function dialog(title, small, body, footer) {
    var ov = el("div", { className: "sk-ov" });
    function close() { ov.parentNode && ov.parentNode.removeChild(ov); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") close(); }
    var dlg = el("div", { className: "sk-dlg" + (small ? " sk-small" : ""), role: "dialog" }, [
      el("div", { className: "sk-hd" }, [title, el("button", { className: "sk-x", type: "button", title: "Close", onclick: close, html: "&times;" })]),
      el("div", { className: "sk-bd" }, body),
      el("div", { className: "sk-ft" }, footer(close))
    ]);
    ov.appendChild(dlg);
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", esc);
    document.body.appendChild(ov);
    return close;
  }
  function seg(options, value, onChange) {
    var box = el("div", { className: "sk-seg" });
    options.forEach(function (o) {
      var b = el("button", { type: "button", textContent: o[1], className: o[0] === value ? "on" : "" , onclick: function () {
        [].forEach.call(box.children, function (c) { c.className = ""; }); b.className = "on"; onChange(o[0]);
      } });
      box.appendChild(b);
    });
    return box;
  }
  function btn(text, primary, onclick) {
    return el("button", { type: "button", className: "btn btn-sm " + (primary ? "btn-primary" : "btn-secondary"), textContent: text, onclick: onclick });
  }

  // the paragraph the cursor is in, if it is an image code: edit that one instead of adding a new one
  function currentImageCode(ed) {
    var $f = ed.state.selection.$from, node = $f.parent;
    if (node.type.name !== "paragraph") return null;
    var m = /^\s*\[image\s+([^\]]*)\]\s*$/i.exec(node.textContent);
    if (!m) return null;
    var a = {}, r = /(\w+)\s*=\s*"([^"]*)"/g, x;
    while ((x = r.exec(m[1]))) a[x[1].toLowerCase()] = x[2];
    return { attrs: a, from: $f.before(), to: $f.after() };
  }

  function insertParagraphs(ed, lines, range) {
    var nodes = lines.map(function (t) { return { type: "paragraph", content: t ? [{ type: "text", text: t }] : [] }; });
    var c = ed.chain().focus();
    if (range) c = c.insertContentAt({ from: range.from, to: range.to }, nodes);
    else c = c.insertContent(nodes);
    c.run();
    // new code: carry on writing on a fresh line below it, not on the code's own line
    if (!range && /^\s*\[(image\s|\/table\])/i.test(ed.state.selection.$from.parent.textContent)) ed.commands.splitBlock();
    // give the typing cursor back to the article once the dialog has closed
    setTimeout(function () { ed.commands.focus(); }, 30);
  }

  // ---------- Image
  function imageDialog() {
    var ed = editor(); if (!ed) return;
    var cur = currentImageCode(ed);
    var a = cur ? cur.attrs : {};
    var st = { src: a.src || "", width: a.width || "100%", align: (a.align || "center").replace("centre", "center"), alt: a.alt || "", caption: a.caption || "" };
    var preset = ["25%", "50%", "75%", "100%"].indexOf(st.width) >= 0;

    var grid = el("div", { className: "sk-grid" }, [el("div", { className: "sk-note", textContent: "Loading images…" })]);
    var err = el("div", { className: "sk-err" });
    var url = el("input", { className: "sk-in", placeholder: "/uploads/picture.webp or https://…", value: st.src, oninput: function () { st.src = url.value.trim(); mark(); draw(); } });
    var search = el("input", { className: "sk-in", placeholder: "Search images", oninput: function () { clearTimeout(search._t); search._t = setTimeout(load, 250); } });
    var file = el("input", { type: "file", accept: "image/*", style: "display:none", onchange: upload });
    var custom = el("input", { className: "sk-in", style: "width:110px", placeholder: "e.g. 420px", value: preset ? "" : st.width,
      oninput: function () { var v = custom.value.trim(); if (/^\d+$/.test(v)) v += "px"; if (/^\d{1,4}(%|px)$/.test(v)) { st.width = v; sizes.querySelectorAll("button").forEach(function (b) { b.className = ""; }); draw(); } } });
    var sizes = seg([["25%", "25%"], ["50%", "50%"], ["75%", "75%"], ["100%", "Full"]], preset ? st.width : "", function (v) { st.width = v; custom.value = ""; draw(); });
    var aligns = seg([["left", "Left"], ["center", "Centre"], ["right", "Right"]], st.align, function (v) { st.align = v; draw(); });
    var alt = el("input", { className: "sk-in", placeholder: "What the picture shows (for Google and screen readers)", value: st.alt, oninput: function () { st.alt = alt.value; } });
    var cap = el("input", { className: "sk-in", placeholder: "Optional text under the picture", value: st.caption, oninput: function () { st.caption = cap.value; draw(); } });
    var prev = el("div", { className: "sk-prev" });

    function draw() {
      prev.innerHTML = "";
      if (!st.src) { prev.appendChild(el("div", { className: "sk-note", textContent: "Pick or upload a picture to see it here." })); return; }
      var w = st.width, fl = st.align === "left" ? "float:left;margin:0 12px 6px 0" : st.align === "right" ? "float:right;margin:0 0 6px 12px" : "margin:0 auto";
      var fig = el("figure", { style: "width:" + w + ";max-width:100%;" + fl }, [el("img", { src: st.src, alt: "" })]);
      if (st.caption) fig.appendChild(el("figcaption", { textContent: st.caption }));
      prev.appendChild(fig);
      prev.appendChild(el("div", { className: "sk-note", style: "clear:both;padding-top:6px", textContent: "Text of the article flows around a left or right picture; on phones it shows full width." }));
    }
    function mark() { [].forEach.call(grid.querySelectorAll(".sk-tile"), function (t) { t.classList.toggle("on", t.dataset.url === st.src); }); }
    function load() {
      api("/media?limit=200&type=image" + (search.value ? "&search=" + encodeURIComponent(search.value) : "")).then(function (d) {
        grid.innerHTML = "";
        (d.media || []).forEach(function (m) {
          grid.appendChild(el("button", { type: "button", className: "sk-tile", title: m.originalName, onclick: function () { st.src = m.url; url.value = m.url; if (!st.alt && m.altText) { st.alt = m.altText; alt.value = m.altText; } mark(); draw(); } },
            [el("img", { src: m.url, alt: "", loading: "lazy" }), el("span", { textContent: m.originalName })]));
          grid.lastChild.dataset.url = m.url;
        });
        if (!grid.children.length) grid.appendChild(el("div", { className: "sk-note", textContent: "No images found." }));
        mark();
      }).catch(function (e) { grid.innerHTML = ""; err.textContent = e.message; });
    }
    function upload() {
      var f = file.files[0]; if (!f) return;
      if (f.size > 4 * 1024 * 1024) { err.textContent = "That picture is bigger than 4 MB. Please make it smaller first."; return; }
      err.textContent = ""; upBtn.disabled = true; upBtn.textContent = "Uploading…";
      var fd = new FormData(); fd.append("file", f);
      api("/media/upload", { method: "POST", body: fd }).then(function (d) {
        st.src = d.url || (d.media && d.media.url); url.value = st.src;
        prev.innerHTML = ""; prev.appendChild(el("div", { className: "sk-note", textContent: "Uploaded. A new picture appears on the website (and here) about a minute after saving." }));
        load();
      }).catch(function (e) { err.textContent = e.message; }).then(function () { upBtn.disabled = false; upBtn.textContent = "Upload from computer"; file.value = ""; });
    }
    var upBtn = btn("Upload from computer", false, function () { file.click(); });

    dialog(cur ? "Edit image" : "Add image", false, [
      el("div", {}, [el("div", { className: "sk-row", style: "justify-content:space-between;margin-bottom:8px" }, [el("span", { className: "sk-lbl", style: "margin:0", textContent: "Media Library" }), el("div", { className: "sk-row" }, [search, upBtn, file])]), grid]),
      el("div", {}, [el("label", { className: "sk-lbl", textContent: "Picture address" }), url]),
      el("div", { className: "sk-two" }, [
        el("div", {}, [el("label", { className: "sk-lbl", textContent: "Size (width of the article)" }), el("div", { className: "sk-row" }, [sizes, custom])]),
        el("div", {}, [el("label", { className: "sk-lbl", textContent: "Position" }), aligns])
      ]),
      el("div", { className: "sk-two" }, [
        el("div", {}, [el("label", { className: "sk-lbl", textContent: "Alt text" }), alt]),
        el("div", {}, [el("label", { className: "sk-lbl", textContent: "Caption" }), cap])
      ]),
      el("div", {}, [el("label", { className: "sk-lbl", textContent: "Preview" }), prev]),
      err
    ], function (close) {
      return [btn("Cancel", false, close), btn(cur ? "Update image" : "Insert image", true, function () {
        if (!/^(\/\S*|https?:\/\/\S+)$/i.test(st.src)) { err.textContent = "Pick a picture first (or give an address that starts with / or https://)."; return; }
        var code = '[image src="' + q(st.src) + '" width="' + st.width + '" align="' + st.align + '"' + (st.alt ? ' alt="' + q(st.alt) + '"' : "") + (st.caption ? ' caption="' + q(st.caption) + '"' : "") + "]";
        insertParagraphs(ed, [code], cur);
        close();
      })];
    });
    draw(); load();
  }

  // ---------- Table
  function tableDialog() {
    var ed = editor(); if (!ed) return;
    var rows = el("input", { className: "sk-in", type: "number", min: "1", max: "50", value: "3" });
    var cols = el("input", { className: "sk-in", type: "number", min: "1", max: "8", value: "3" });
    dialog("Add table", true, [
      el("div", { className: "sk-two" }, [
        el("div", {}, [el("label", { className: "sk-lbl", textContent: "Columns" }), cols]),
        el("div", {}, [el("label", { className: "sk-lbl", textContent: "Rows (below the heading row)" }), rows])
      ]),
      el("div", { className: "sk-note", html: "The table is added as lines like <b>| Name | Price |</b>. Type over the words between the <b>|</b> signs. The first line is the heading row. To add a row, copy a line; to add a column, add another <b>|</b> part to every line. Keep <b>[table]</b> and <b>[/table]</b> as they are." })
    ], function (close) {
      return [btn("Cancel", false, close), btn("Insert table", true, function () {
        var c = Math.min(8, Math.max(1, parseInt(cols.value, 10) || 3)), r = Math.min(50, Math.max(1, parseInt(rows.value, 10) || 3));
        var line = function (f) { var a = []; for (var i = 1; i <= c; i++) a.push(f(i)); return "| " + a.join(" | ") + " |"; };
        var lines = ["[table]", line(function (i) { return "Heading " + i; })];
        for (var j = 1; j <= r; j++) lines.push(line(function () { return "…"; }));
        lines.push("[/table]");
        insertParagraphs(ed, lines);
        close();
      })];
    });
  }

  // ---------- put the buttons in the toolbar (the editor is drawn by React, so keep checking)
  function addButtons() {
    var pm = editorEl(); if (!pm || !pm.editor) return;
    var bold = [].find.call(document.querySelectorAll("button"), function (b) { return b.textContent.trim() === "Bold"; });
    var bar = bold && bold.parentElement;
    if (!bar || bar.querySelector(".sk-tool")) return;
    function tool(text, title, fn) {
      return el("button", { type: "button", className: "btn btn-secondary btn-sm sk-tool", style: "padding:4px 8px", textContent: text, title: title,
        onmousedown: function (e) { e.preventDefault(); }, onclick: fn });
    }
    // a new article starts with "Start drafting…" as real text: clear it when the writer starts
    var START = "Start drafting your high-impact insights here...";
    pm.addEventListener("focus", function () { var ed = pm.editor; if (ed && ed.getText().trim() === START) ed.commands.clearContent(true); });
    bar.appendChild(tool("Image", "Add a picture (put the cursor on an image line to change it)", imageDialog));
    bar.appendChild(tool("Table", "Add a table", tableDialog));
  }

  function start() {
    document.head.appendChild(el("style", { textContent: CSS }));
    addButtons();
    new MutationObserver(function () { if (/^\/admin\/blog/.test(location.pathname)) addButtons(); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
