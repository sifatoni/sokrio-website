/*
 * Admin -> Analytics. Written by hand (not built by Next.js), in the same form as the other admin page files.
 * Data: GET /api/v1/analytics/live, /report?range=... and /search?range=... (api/_cms/analytics.js).
 * This folder is cached for a year: after a change give the file a new name (page-sk5.js ...) and change it in
 * admin/analytics/index.html and admin/analytics/__rsc.txt too.
 */
(self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([[8810], {
  8811: function (e, t, r) { Promise.resolve().then(r.bind(r, 8812)); },
  8812: function (e, t, r) {
    "use strict";
    r.r(t); r.d(t, { default: function () { return AnalyticsPage; } });
    var React = r(7653), auth = r(5381), api = r(7322), Shell = r(1460).Z;
    var h = React.createElement, useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;

    var CSS = "\
.an{--an-1:#0ea5e9;--an-wash:rgba(14,165,233,.12);--an-track:rgba(148,163,184,.14);--an-grid:rgba(148,163,184,.16);--an-up:#34d399;--an-down:#f87171;--an-surf:#131a29;display:flex;flex-direction:column;gap:20px;color:var(--text-primary)}\
[data-theme=light] .an{--an-1:#0284c7;--an-wash:rgba(2,132,199,.1);--an-track:#e8eef5;--an-grid:#e6ebf2;--an-up:#047857;--an-down:#b91c1c;--an-surf:#fff}\
.an *{box-sizing:border-box}.an-c{background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:14px;padding:20px 22px;min-width:0}\
.an h2{font-size:15px;line-height:1.35;margin:0}.an .q{color:var(--text-muted);font-size:12.5px;margin-top:2px}\
.an-live{display:grid;grid-template-columns:minmax(210px,.8fr) minmax(0,1.5fr) minmax(0,1.2fr);gap:28px;align-items:start}\
.an-now{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--text-secondary)}\
.an-dot{width:9px;height:9px;border-radius:50%;background:#10b981;position:relative;flex:none}\
.an-dot:after{content:'';position:absolute;inset:0;border-radius:50%;background:#10b981;animation:anp 2s ease-out infinite}\
@keyframes anp{from{transform:scale(1);opacity:.6}to{transform:scale(2.8);opacity:0}}\
.an-hero{font-family:var(--font-body);font-size:60px;line-height:1;font-weight:700;letter-spacing:-.03em;margin:14px 0 8px}\
.an-sub{font-size:13px;color:var(--text-secondary)}\
.an-min{display:flex;align-items:flex-end;gap:2px;height:96px;margin-top:14px;border-bottom:1px solid var(--an-grid)}\
.an-min button{flex:1 1 0;min-width:0;height:100%;display:flex;align-items:flex-end;justify-content:center;background:none;border:0;padding:0;cursor:default}\
.an-min i{display:block;width:100%;max-width:14px;border-radius:3px 3px 0 0;background:var(--an-1);min-height:0}\
.an-min button.z i{height:2px!important;border-radius:0;background:var(--an-track)}\
.an-min button:hover i,.an-min button:focus-visible i{filter:brightness(1.2)}\
.an-ax{display:flex;justify-content:space-between;color:var(--text-muted);font-size:11.5px;margin-top:6px}\
.an-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}\
.an-seg{display:inline-flex;padding:4px;gap:2px;border-radius:11px;background:var(--bg-card);border:1px solid var(--border-subtle)}\
.an-seg button{border:0;background:none;color:var(--text-secondary);font:inherit;font-size:13px;font-weight:600;padding:8px 15px;border-radius:8px;cursor:pointer;white-space:nowrap}\
.an-seg button:hover{color:var(--text-primary)}.an-seg button[aria-pressed=true]{background:#0369a1;color:#fff}\
.an-seg.s button{padding:5px 11px;font-size:12.5px}\
.an button:focus-visible,.an summary:focus-visible,.an a:focus-visible,.an-ch:focus-visible{outline:2px solid var(--border-focus);outline-offset:2px}\
.an-tiles{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}\
.an-tile{padding:16px 18px}.an-tile .l{font-size:12.5px;font-weight:600;color:var(--text-secondary)}\
.an-tile .v{font-family:var(--font-body);font-size:28px;font-weight:700;letter-spacing:-.02em;line-height:1.2;margin:6px 0 2px}\
.an-tile .d{font-size:12.5px;font-weight:600;color:var(--text-muted)}.an-tile .d.up{color:var(--an-up)}.an-tile .d.down{color:var(--an-down)}\
.an-tile .x{font-size:12px;color:var(--text-muted);margin-top:8px;line-height:1.4}\
.an-say{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 26px;margin:12px 0 0;padding:0;list-style:none}\
.an-say li{font-size:14.5px;line-height:1.5;color:var(--text-secondary);padding-left:14px;border-left:2px solid var(--an-1)}.an-say b{color:var(--text-primary);font-weight:700}\
.an-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}\
.an-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px;flex-wrap:wrap}\
.an-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:13px}\
.an-l .r{display:flex;justify-content:space-between;gap:14px;font-size:13.5px;line-height:1.4}\
.an-l .n{min-width:0;overflow-wrap:anywhere;color:var(--text-primary)}.an-l .n a:hover{text-decoration:underline}\
.an-l .m{flex:none;font-weight:700;font-variant-numeric:tabular-nums}.an-l .m span{font-weight:500;color:var(--text-muted);margin-left:8px;display:inline-block;min-width:34px;text-align:right}\
.an-l .b{height:6px;border-radius:0 4px 4px 0;background:var(--an-track);margin-top:6px;overflow:hidden}.an-l .b i{display:block;height:100%;border-radius:0 4px 4px 0;background:var(--an-1);min-width:3px}\
.an-none{color:var(--text-muted);font-size:13.5px;padding:10px 0}\
.an-ch{position:relative;touch-action:pan-y}.an-ch svg{display:block;width:100%;overflow:visible}.an-ch text{fill:var(--text-muted);font-size:11.5px;font-family:var(--font-body)}\
.an-tip{position:absolute;top:0;pointer-events:none;background:var(--an-surf);border:1px solid var(--border-subtle);border-radius:10px;box-shadow:0 8px 26px rgba(0,0,0,.28);padding:9px 12px;font-size:12.5px;color:var(--text-secondary);white-space:nowrap;z-index:5}\
.an-tip b{display:block;color:var(--text-primary);font-size:16px}\
.an details{margin-top:12px}.an summary{cursor:pointer;font-size:12.5px;font-weight:600;color:var(--t-38bdf8);width:max-content}\
.an-tb{max-height:260px;overflow:auto;margin-top:10px}.an-tb table{width:100%;border-collapse:collapse;font-size:13px}.an-tb th,.an-tb td{text-align:right;padding:7px 10px;border-bottom:1px solid var(--an-grid);font-variant-numeric:tabular-nums}.an-tb th{color:var(--text-muted);font-weight:600}.an-tb th:first-child,.an-tb td:first-child{text-align:left}\
.an-heat{--h0:rgba(148,163,184,.08);--h1:#12304a;--h2:#0d4468;--h3:#075a8a;--h4:#0369a1;--h5:#38bdf8;--i5:#06121f}\
[data-theme=light] .an-heat{--h0:#f1f5f9;--h1:#e0f2fe;--h2:#bae6fd;--h3:#7dd3fc;--h4:#0369a1;--h5:#0c4a6e;--i5:#fff}\
.an-heat table{width:100%;border-collapse:separate;border-spacing:3px;table-layout:fixed;font-size:12.5px;font-variant-numeric:tabular-nums}.an-heat th{font-weight:500;color:var(--text-muted);font-size:11.5px;line-height:1.25;padding:2px 0;text-align:center}.an-heat th:first-child{width:44px;text-align:left}\
.an-heat td{height:32px;text-align:center;border-radius:5px;background:var(--h0);color:var(--text-primary);padding:0}.an-heat .s1{background:var(--h1)}.an-heat .s2{background:var(--h2)}.an-heat .s3{background:var(--h3)}.an-heat .s4{background:var(--h4);color:#fff}.an-heat .s5{background:var(--h5);color:var(--i5);font-weight:700}\
.an-key{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--text-muted);margin-top:12px}.an-key i{width:18px;height:10px;border-radius:3px}.an-key .s1{background:var(--h1)}.an-key .s2{background:var(--h2)}.an-key .s3{background:var(--h3)}.an-key .s4{background:var(--h4)}.an-key .s5{background:var(--h5)}\
.an-gs{display:flex;flex-wrap:wrap;gap:10px 34px;margin-bottom:16px}.an-gs div{font-size:12.5px;color:var(--text-secondary)}.an-gs b{display:block;font-size:24px;line-height:1.25;letter-spacing:-.02em;color:var(--text-primary);font-family:var(--font-body)}\
.an-w table{width:100%;border-collapse:collapse;font-size:13.5px}.an-w th{font-size:12px;font-weight:600;color:var(--text-muted);text-align:right;padding:0 0 8px 12px}.an-w td{padding:9px 0 9px 12px;border-top:1px solid var(--an-grid);text-align:right;font-variant-numeric:tabular-nums;vertical-align:top}.an-w th:first-child,.an-w td:first-child{text-align:left;padding-left:0;overflow-wrap:anywhere}.an-w a:hover{text-decoration:underline}\
.an-tipbox{margin-top:16px;border-left:2px solid var(--an-1);padding-left:14px;font-size:14px;line-height:1.55;color:var(--text-secondary)}.an-tipbox b{color:var(--text-primary)}\
.an-dim{opacity:.5;transition:opacity .15s}\
.an-steps{margin:16px 0 0;padding:0;list-style:none;counter-reset:s;display:flex;flex-direction:column;gap:14px;max-width:760px}\
.an-steps li{counter-increment:s;position:relative;padding-left:42px;font-size:14px;line-height:1.55;color:var(--text-secondary)}.an-steps li:before{content:counter(s);position:absolute;left:0;top:0;width:28px;height:28px;border-radius:50%;background:var(--an-wash);color:var(--t-38bdf8);font-weight:700;font-size:13px;display:grid;place-items:center}\
.an-steps b{color:var(--text-primary)}.an-steps a{color:var(--t-38bdf8);text-decoration:underline;text-underline-offset:3px}.an code{background:var(--an-track);padding:2px 7px;border-radius:6px;font-size:13px;overflow-wrap:anywhere;color:var(--text-primary)}\
.an-warn{border-left:3px solid #f59e0b;padding:10px 14px;background:rgba(245,158,11,.1);border-radius:0 10px 10px 0;margin-top:14px;font-size:14px;color:var(--text-primary);max-width:760px}\
.an-foot{color:var(--text-muted);font-size:12.5px;line-height:1.6}\
@media(max-width:1280px){.an-say{grid-template-columns:repeat(2,minmax(0,1fr))}.an-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.an-live{grid-template-columns:minmax(190px,.8fr) minmax(0,1.6fr)}.an-live>:last-child{grid-column:1/-1}}\
@media(max-width:760px){.an{gap:14px}.an-c{padding:16px}.an-tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.an-tile .v{font-size:25px}.an-two,.an-live,.an-say{grid-template-columns:minmax(0,1fr);gap:14px}.an-live{gap:22px}.an-bar .an-seg{width:100%}.an-bar .an-seg button{flex:1;padding:11px 4px}.an-seg.s button{padding:9px 13px}.an-hero{font-size:52px}.an summary{padding:8px 0}}\
@media(prefers-reduced-motion:reduce){.an-dot:after{animation:none}}";

    // ---------- small helpers
    function num(n) { return Math.round(n || 0).toLocaleString("en-GB"); }
    function big(n) { return n >= 100000 ? (n / 1000).toFixed(0) + "K" : num(n); }
    function time(s) { s = Math.round(s || 0); return s < 60 ? s + "s" : Math.floor(s / 60) + "m " + (s % 60) + "s"; }
    function pct(a, b) { if (!b) return "0%"; var p = a / b * 100; return (p > 0 && p < 1 ? "<1" : Math.round(p)) + "%"; }
    function many(n, one, more) { return num(n) + " " + (n === 1 ? one : more); }
    function clock(iso) { return new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }); }
    function hour(t) { var x = Number(t); return (x % 12 || 12) + (x < 12 ? " am" : " pm"); }
    function day(t, long) { return new Date(t + "T00:00:00Z").toLocaleDateString("en-GB", long ? { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" }); }
    var total = function (l) { return l.reduce(function (a, x) { return a + x.value; }, 0); };

    var RANGES = [["today", "Today"], ["7", "7 days"], ["28", "28 days"], ["90", "90 days"]];
    var BEFORE = { today: "yesterday", 7: "the 7 days before", 28: "the 28 days before", 90: "the 90 days before" };

    function Card(p) {
      return h("section", { className: "an-c" + (p.dim ? " an-dim" : "") },
        h("div", { className: "an-hd" }, h("div", null, h("h2", null, p.title), p.sub && h("div", { className: "q" }, p.sub)), p.right || null), p.children);
    }

    // a ranked list with a bar behind each value
    function Bars(p) {
      var list = p.items || [];
      if (!list.length) return h("div", { className: "an-none" }, p.empty || "Nothing to show for this period yet.");
      var max = Math.max.apply(null, list.map(function (x) { return x.value; })) || 1, sum = p.share ? p.sum || total(list) : 0;
      return h("ul", { className: "an-l" }, list.map(function (x, i) {
        return h("li", { key: (x.path || x.key || x.name) + i },
          h("div", { className: "r" },
            h("span", { className: "n", title: x.path || undefined }, x.path ? h("a", { href: "https://sokrio.com" + x.path, target: "_blank", rel: "noreferrer" }, x.name) : x.name),
            h("span", { className: "m" }, num(x.value), p.share ? h("span", null, pct(x.value, sum)) : null)),
          h("div", { className: "b", "aria-hidden": "true" }, h("i", { style: { width: Math.max(x.value / max * 100, 0) + "%" } })));
      }));
    }

    function Switch(p) {
      return h("div", { className: "an-seg" + (p.small ? " s" : ""), role: "group", "aria-label": p.label }, p.items.map(function (x) {
        return h("button", { key: x[0], type: "button", "aria-pressed": p.value === x[0], onClick: function () { p.onChange(x[0]); } }, x[1]);
      }));
    }

    // ---------- right now
    function Live(p) {
      var d = p.data, tip = useState(null), max;
      if (!d) return h("section", { className: "an-c" }, h("div", { className: "an-now" }, h("span", { className: "an-dot" }), "Right now"), h("div", { className: "an-none" }, p.error || "Loading\u2026"));
      max = Math.max.apply(null, d.perMinute.concat(1));
      var on = tip[0];
      return h("section", { className: "an-c" + (p.error ? " an-dim" : "") }, h("div", { className: "an-live" },
        h("div", null,
          h("div", { className: "an-now" }, h("span", { className: "an-dot" }), "Right now"),
          h("div", { className: "an-hero" }, num(d.users)),
          h("div", { className: "an-sub" }, (d.users === 1 ? "person" : "people") + " on the website in the last 30 minutes"),
          h("div", { className: "an-sub", style: { marginTop: "6px" } }, h("b", { style: { color: "var(--text-primary)" } }, num(d.users5)), " in the last 5 minutes \u00b7 ", h("b", { style: { color: "var(--text-primary)" } }, num(d.views)), d.views === 1 ? " page opened" : " pages opened"),
          !d.users && d.views ? h("div", { className: "an-sub", style: { marginTop: "6px" } }, "Google counts a person only when they are new or stay for a moment, so a very short visit shows as a page without a person.") : null,
          h("div", { className: "q", style: { marginTop: "12px" } }, p.error ? "Not updated: " + p.error : "Updated " + clock(d.at) + ", refreshes by itself")),
        h("div", null,
          h("h2", null, "People, minute by minute"),
          h("div", { className: "q", "aria-live": "off" }, on === null ? "Highest: " + many(Math.max.apply(null, d.perMinute), "person", "people") + " in one minute" : many(d.perMinute[on], "person", "people") + ", " + (on === 29 ? "this minute" : many(29 - on, "minute", "minutes") + " ago")),
          h("div", { className: "an-min", onMouseLeave: function () { tip[1](null); } }, d.perMinute.map(function (v, i) {
            return h("button", { key: i, type: "button", tabIndex: v ? 0 : -1, className: v ? "" : "z", "aria-label": many(v, "person", "people") + ", " + (29 - i) + " minutes ago", onMouseEnter: function () { tip[1](i); }, onFocus: function () { tip[1](i); }, onBlur: function () { tip[1](null); }, onClick: function () { tip[1](i); } },
              h("i", { style: { height: v / max * 100 + "%" } }));
          })),
          h("div", { className: "an-ax" }, h("span", null, "30 min ago"), h("span", null, "15 min ago"), h("span", null, "now"))),
        h("div", null,
          h("h2", { style: { marginBottom: "14px" } }, "Pages people opened just now"),
          h(Bars, { items: d.pages.slice(0, 4), empty: "Nobody is on the website at this moment." }),
          d.places.length ? h("div", { className: "an-sub", style: { marginTop: "16px" } }, "From: " + d.places.slice(0, 4).map(function (x) { return x.name + " (" + num(x.value) + ")"; }).join(" \u00b7 ")) : null)));
    }

    // ---------- the big line
    function Trend(p) {
      var box = useRef(null), w = useState(720), on = useState(null), key = p.metric, data = p.data, H = 230, L = 38, R = 14, T = 14, B = 26;
      useEffect(function () {
        if (!box.current || !window.ResizeObserver) return;
        var o = new ResizeObserver(function (x) { w[1](Math.max(260, Math.round(x[0].contentRect.width))); });
        o.observe(box.current); return function () { o.disconnect(); };
      }, []);
      var W = w[0], n = data.length, top = Math.max.apply(null, data.map(function (x) { return x[key]; }).concat(1));
      var step = Math.pow(10, Math.floor(Math.log10(top))), k = [1, 2, 5, 10].map(function (m) { return m * step / 2; }).filter(function (s) { return s >= 1 && Math.ceil(top / s) <= 4; })[0] || Math.max(1, step), ticks = [], v;
      if (k % 1) k = Math.ceil(k);
      var maxY = Math.ceil(top / k) * k;
      for (v = 0; v <= maxY; v += k) ticks.push(v);
      var X = function (i) { return n < 2 ? (L + W - R) / 2 : L + i * (W - L - R) / (n - 1); }, Y = function (y) { return T + (1 - y / maxY) * (H - T - B); };
      var line = data.map(function (x, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(x[key]).toFixed(1); }).join("");
      var label = function (x, long) { return p.range === "today" ? hour(x.t) : day(x.t, long); };
      var every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 74)))), word = key === "users" ? ["visitor", "visitors"] : ["page view", "page views"];
      function move(e) { var b = box.current.getBoundingClientRect(), x = e.clientX - b.left; on[1](n < 2 ? 0 : Math.min(n - 1, Math.max(0, Math.round((x - L) / ((W - L - R) / (n - 1)))))); }
      function keys(e) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); on[1](Math.min(n - 1, Math.max(0, (on[0] === null ? n - 1 : on[0]) + (e.key === "ArrowLeft" ? -1 : 1)))); } if (e.key === "Escape") on[1](null); }
      var i = on[0] !== null && on[0] < n ? on[0] : null, end = i === null ? n - 1 : i;
      return h("div", { className: "an-ch", ref: box, tabIndex: 0, role: "img", "aria-label": (key === "users" ? "Visitors" : "Page views") + " over time, highest " + num(top) + ". Use the arrow keys to read each point.", onPointerMove: move, onPointerDown: move, onPointerLeave: function () { on[1](null); }, onKeyDown: keys, onBlur: function () { on[1](null); } },
        h("svg", { viewBox: "0 0 " + W + " " + H, height: H, "aria-hidden": "true" },
          ticks.map(function (y) { return h("g", { key: y }, h("line", { x1: L, x2: W - R, y1: Y(y), y2: Y(y), stroke: "var(--an-grid)", strokeWidth: 1 }), h("text", { x: L - 8, y: Y(y) + 4, textAnchor: "end" }, big(y))); }),
          data.map(function (x, j) { return (n - 1 - j) % every ? null : h("text", { key: j, x: X(j), y: H - 6, textAnchor: n > 1 && j === n - 1 ? "end" : j === 0 && n > 1 ? "start" : "middle" }, label(x)); }),
          n > 1 ? h("path", { d: line + "L" + X(n - 1) + " " + Y(0) + "L" + X(0) + " " + Y(0) + "Z", fill: "var(--an-wash)" }) : null,
          n > 1 ? h("path", { d: line, fill: "none", stroke: "var(--an-1)", strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" }) : null,
          i !== null ? h("line", { x1: X(i), x2: X(i), y1: T, y2: H - B, stroke: "var(--text-muted)", strokeWidth: 1 }) : null,
          h("circle", { cx: X(end), cy: Y(data[end][key]), r: 5, fill: "var(--an-1)", stroke: "var(--an-surf)", strokeWidth: 2 })),
        i !== null ? h("div", { className: "an-tip", style: X(i) > W / 2 ? { right: W - X(i) + 12 + "px" } : { left: X(i) + 12 + "px" } }, h("b", null, many(data[i][key], word[0], word[1])), label(data[i], true)) : null);
    }

    // ---------- the numbers at the top
    function Tile(p) {
      var d = null;
      if (p.before !== undefined) {
        if (!p.before && !p.now) d = null;
        else if (!p.before) d = h("div", { className: "d" }, "none " + (p.range === "today" ? "yesterday" : "in the period before"));
        else if (p.range === "today") d = h("div", { className: "d" }, "yesterday " + p.show(p.before));
        else {
          var c = Math.round((p.now - p.before) / p.before * 100);
          d = h("div", { className: "d " + (c > 0 ? "up" : c < 0 ? "down" : "") }, c === 0 ? "same as before" : (c > 0 ? "\u25b2 " : "\u25bc ") + Math.abs(c) + "% " + (c > 0 ? "more" : "less"));
        }
      }
      return h("div", { className: "an-c an-tile" }, h("div", { className: "l" }, p.label), h("div", { className: "v" }, p.show(p.now)), d, h("div", { className: "x" }, p.help));
    }

    // two or three plain sentences made from the numbers
    function sentences(r) {
      var o = [], visits = total(r.channels), dev = total(r.devices), first = r.channels[0], phone = r.devices.filter(function (x) { return x.name === "Phone"; })[0], page = r.pages.filter(function (x) { return x.path !== "/"; })[0], city = r.cities.filter(function (x) { return x.name !== "Not known"; })[0], best;
      if (first && visits) o.push(["Most visits came from ", first.name.charAt(0).toLowerCase() === "g" ? first.name : first.name.charAt(0).toLowerCase() + first.name.slice(1), ": " + pct(first.value, visits) + " of all visits."]);
      if (r.leadsFrom && r.leadsFrom[0] && r.leadsFrom[0].name !== "Not known") o.push([r.now.leads === 1 ? "The contact form came from: " : "Most contact forms came from: ", r.leadsFrom[0].name, "."]);
      if (page) o.push(["After the home page, people opened ", page.name, " the most (" + many(page.value, "time", "times") + ")."]);
      if (dev) o.push(["", pct(phone ? phone.value : 0, dev), " of visitors used a phone."]);
      if (city) o.push(["Most visitors were in ", city.name, "."]);
      if (r.range !== "today") { best = r.trend.slice().sort(function (a, b) { return b.users - a.users; })[0]; if (best && best.users) o.push(["The busiest day was ", day(best.t, true), " with " + many(best.users, "visitor", "visitors") + "."]); }
      return o.slice(0, 4);
    }

    // ---------- buttons pressed and forms sent (counted since 24 December 2026)
    var PRESSED = ["click_free_trial", "click_demo", "click_contact", "click_phone", "click_email", "click_app", "newsletter_signup", "job_application"], BUILT_IN = ["page_view", "session_start"];

    // ---------- when people visit: 7 days by 8 blocks of three hours
    var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], HOURS = [["12", "am"], ["3", "am"], ["6", "am"], ["9", "am"], ["12", "pm"], ["3", "pm"], ["6", "pm"], ["9", "pm"]];
    function block(i) { var a = HOURS[i], b = HOURS[(i + 1) % 8]; return a[0] + " " + a[1] + " to " + b[0] + " " + b[1]; }
    function Week(p) {
      var max = Math.max.apply(null, p.data.map(function (d) { return Math.max.apply(null, d); })), best = null;
      if (!max) return h("div", { className: "an-none" }, "Nothing to show for this period yet.");
      p.data.forEach(function (d, i) { d.forEach(function (v, j) { if (v === max && !best) best = [i, j]; }); });
      return h("div", { className: "an-heat" },
        h("table", null,
          h("thead", null, h("tr", null, h("th", { scope: "col", "aria-label": "Day" }), HOURS.map(function (x, j) { return h("th", { key: j, scope: "col", "aria-label": block(j) }, x[0], h("br"), x[1]); }))),
          h("tbody", null, p.data.map(function (d, i) {
            return h("tr", { key: i }, h("th", { scope: "row", "aria-label": DAYS[i] }, DAYS[i].slice(0, 3)), d.map(function (v, j) {
              return h("td", { key: j, className: v ? "s" + Math.min(5, Math.ceil(v / max * 5)) : "", title: DAYS[i] + ", " + block(j) + ": " + many(v, "visit", "visits") }, v ? big(v) : "");
            }));
          }))),
        h("div", { className: "an-key", "aria-hidden": "true" }, "Fewer", [1, 2, 3, 4, 5].map(function (x) { return h("i", { key: x, className: "s" + x }); }), "More visits"),
        h("div", { className: "an-tipbox" }, "Busiest: ", h("b", null, DAYS[best[0]] + ", " + block(best[1])), " (" + many(max, "visit", "visits") + ")."));
    }

    // ---------- where the contact forms came from
    function Leads(p) {
      var by = useState("from"), r = p.data, list = by[0] === "from" ? r.leadsFrom : r.leadsPage;
      return h(Card, { title: "Where contact forms came from", sub: by[0] === "from" ? "How the senders found the website" : "The first page the senders opened", right: h(Switch, { small: true, label: "Source or first page", value: by[0], onChange: by[1], items: [["from", "Source"], ["page", "First page"]] }) },
        list ? h(Bars, { items: list, share: true, empty: "No contact form was sent in this period." }) : h("div", { className: "an-none" }, "Google did not send this part. Please try again later."));
    }

    // ---------- Google Search: give the website's own Google account access (once)
    var API_PAGE = "https://console.cloud.google.com/apis/library/", PROJECT = "?project=sokrio-website";
    function ConnectSearch(p) {
      var busy = useState(false), note = useState(""), bad = useState(""), alive = React.useRef(true);
      useEffect(function () { alive.current = true; return function () { alive.current = false; }; }, []);
      var link = function (id, text) { return h("a", { href: API_PAGE + id + PROJECT, target: "_blank", rel: "noreferrer" }, text); }, b = function (t) { return h("b", null, t); };
      function stop(text) { if (alive.current) { busy[1](false); note[1](""); bad[1](text); } }
      function run(left) {
        p.post("/api/v1/analytics/connect").then(function (d) {
          if (!alive.current) return;
          if (!d.connected) return stop(d.message);
          if (d.step === "done") { note[1]("Connected. Loading the words\u2026"); return p.onRetry(); }
          if (!left) return stop("Google has not seen the change yet. Please press Connect again in a few minutes.");
          note[1]("The website is being updated and Google is checking it. This takes one to three minutes. Please keep this page open.");
          setTimeout(function () { if (alive.current) run(left - 1); }, 20000);
        }).catch(function (e) { stop((e && e.message) || "No answer. Please try again."); });
      }
      return h(Card, { title: "What people type in Google", sub: "The words people searched when Google showed sokrio.com, and your place in the list. You do this only once." },
        h("ol", { className: "an-steps", style: { marginTop: 0 } },
          h("li", null, "Open ", link("searchconsole.googleapis.com", "Google Search Console API"), " and press ", b("Enable"), ".", p.reason === "search-access" ? " Done already." : ""),
          h("li", null, "Open ", link("siteverification.googleapis.com", "Site Verification API"), " and press ", b("Enable"), "."),
          h("li", null, "Press ", b("Connect"), " here. It adds a small hidden tag to the home page, and Google then lists ", h("code", null, p.email), " as an owner of sokrio.com in Search Console. The Website Manager uses it only to read numbers.")),
        h("div", { style: { marginTop: "18px" } }, h("button", { type: "button", className: "btn btn-primary", disabled: busy[0], onClick: function () { busy[1](true); bad[1](""); note[1]("Asking Google\u2026"); run(12); } }, busy[0] ? "Connecting\u2026" : "Connect")),
        h("div", { role: "status" }, note[0] ? h("div", { className: "an-tipbox" }, note[0]) : null, bad[0] ? h("div", { className: "an-tipbox" }, h("b", null, bad[0])) : null));
    }

    // ---------- Google Search: what people typed
    function Search(p) {
      var d = p.data, by = useState("words");
      var title = "What people type in Google";
      if (!d) return h(Card, { title: title }, h("div", { className: "an-none" }, p.error || "Loading\u2026"));
      if (!d.connected) {
        if (d.reason !== "search-off" && d.reason !== "search-access") return null;   // not the Master Admin, or the key itself has a problem
        return h(ConnectSearch, { reason: d.reason, email: d.email, post: p.post, onRetry: p.onRetry });
      }
      var s = d.search, n = s.now, was = s.before, list = s[by[0]], place = function (x) { return x ? x.toFixed(1) : "\u2013"; };
      var change = function (a, c) { if (!c) return ""; var x = Math.round((a - c) / c * 100); return x === 0 ? ", same as before" : ", " + (x > 0 ? "\u25b2 " : "\u25bc ") + Math.abs(x) + "%"; };
      return h(Card, { dim: p.busy, title: title, sub: day(s.from) + " to " + day(s.to) + ". Google sends these numbers two or three days late.", right: h(Switch, { small: true, label: "Words or pages", value: by[0], onChange: by[1], items: [["words", "Words"], ["pages", "Pages"]] }) },
        h("div", { className: "an-gs" },
          h("div", null, h("b", null, big(n.seen)), "times shown in Google" + change(n.seen, was.seen)),
          h("div", null, h("b", null, big(n.clicks)), "clicks to the website" + change(n.clicks, was.clicks)),
          h("div", null, h("b", null, place(n.place)), "average place, 1 is the top")),
        list.length ? h("div", { className: "an-w" }, h("table", null,
          h("thead", null, h("tr", null, h("th", { scope: "col" }, by[0] === "words" ? "Words" : "Page"), h("th", { scope: "col" }, "Shown"), h("th", { scope: "col" }, "Clicks"), h("th", { scope: "col" }, "Place"))),
          h("tbody", null, list.map(function (x, i) { return h("tr", { key: i }, h("td", null, x.path ? h("a", { href: "https://sokrio.com" + x.path, target: "_blank", rel: "noreferrer" }, x.name) : x.name), h("td", null, num(x.seen)), h("td", null, num(x.clicks)), h("td", null, place(x.place))); }))))
          : h("div", { className: "an-none" }, n.seen ? "Google hides words that only a few people typed. They appear here when more people search." : "Google has not shown the website in this period yet."),
        s.near.length ? h("div", { className: "an-tipbox" }, "Easiest to improve: ", s.near.map(function (x, i) { return h(React.Fragment, { key: i }, i ? ", " : "", h("b", null, x.name), " (place " + place(x.place) + ")"); }), ". People see you there but not at the top. A better page or a blog post on these words can bring more visitors.") : null);
    }

    function Report(p) {
      var r = p.data, metric = useState("users"), where = useState("cities"), n = r.now, b = r.before, dim = p.busy;
      var direct = function (l) { return l === "Direct" ? "Typed the address or a saved link" : l; };
      if (!n.visits && !n.views) return h("section", { className: "an-c" + (dim ? " an-dim" : "") }, h("h2", null, r.range === "today" ? "No visits recorded today yet" : "No visits recorded in this period yet"), h("div", { className: "an-sub", style: { marginTop: "6px" } }, "Google needs a few hours, sometimes up to two days, to count new visits here. \u201cRight now\u201d above works at once."));
      var say = sentences(r);
      return h("div", { className: "an" + (dim ? " an-dim" : ""), style: { gap: undefined }, "aria-busy": dim },
        h("div", { className: "an-tiles" },
          h(Tile, { label: "Visitors", now: n.users, before: b.users, range: r.range, show: big, help: "Different people. " + num(n.newUsers) + " came for the first time." }),
          h(Tile, { label: "Visits", now: n.visits, before: b.visits, range: r.range, show: big, help: "One person can visit more than once." }),
          h(Tile, { label: "Page views", now: n.views, before: b.views, range: r.range, show: big, help: n.visits ? (n.views / n.visits).toFixed(1) + " pages in one visit." : "Pages opened." }),
          h(Tile, { label: "Time per visit", now: n.seconds, before: b.seconds, range: r.range, show: time, help: "How long a visit lasts, on average." }),
          h(Tile, { label: "Interested visits", now: n.engaged, before: b.engaged || undefined, range: r.range, show: function (x) { return Math.round(x * 100) + "%"; }, help: "Stayed over 10 seconds or opened a second page." }),
          h(Tile, { label: "Contact forms sent", now: n.leads, before: b.leads, range: r.range, show: big, help: "New leads from the Contact page." })),
        say.length ? h(Card, { title: "In short" }, h("ul", { className: "an-say", style: { marginTop: 0 } }, say.map(function (s, i) { return h("li", { key: i }, s[0], h("b", null, s[1]), s[2]); }))) : null,
        h(Card, { title: metric[0] === "users" ? "Visitors over time" : "Page views over time", sub: r.range === "today" ? "Hour by hour, today" : "Day by day, " + day(r.trend[0].t) + " to today", right: h(Switch, { small: true, label: "What the chart shows", value: metric[0], onChange: metric[1], items: [["users", "Visitors"], ["views", "Page views"]] }) },
          h(Trend, { data: r.trend, metric: metric[0], range: r.range }),
          h("details", null, h("summary", null, "Show as a table"), h("div", { className: "an-tb" }, h("table", null,
            h("thead", null, h("tr", null, h("th", null, r.range === "today" ? "Hour" : "Day"), h("th", null, "Visitors"), h("th", null, "Page views"))),
            h("tbody", null, r.trend.slice().reverse().map(function (x) { return h("tr", { key: x.t }, h("td", null, r.range === "today" ? hour(x.t) : day(x.t, true)), h("td", null, num(x.users)), h("td", null, num(x.views))); })))))),
        h("div", { className: "an-two" },
          h(Card, { title: "Most viewed pages", sub: "How many times each page was opened" }, h(Bars, { items: r.pages })),
          h(Card, { title: "Buttons and sign-ups", sub: "Presses and sent forms, counted since 24 December 2026" }, h(Bars, { items: r.events.filter(function (x) { return PRESSED.indexOf(x.key) >= 0; }), empty: "No contact button was pressed in this period." })),
          h(Leads, { data: r }),
          h(Card, { title: "How people found us", sub: "Visits, and the share of all visits" }, h(Bars, { items: r.channels, share: true })),
          h(Card, { title: "Where visitors are", sub: "Visitors by place", right: h(Switch, { small: true, label: "Cities or countries", value: where[0], onChange: where[1], items: [["cities", "Cities"], ["countries", "Countries"]] }) }, h(Bars, { items: r[where[0]] })),
          h(Card, { title: "Websites that sent visitors", sub: "Visits from each website" }, h(Bars, { items: r.sources.map(function (x) { return { name: direct(x.name), value: x.value }; }) })),
          h(Card, { title: "Phone or computer", sub: "Visitors, and the share of all visitors" }, h(Bars, { items: r.devices, share: true })),
          h(Card, { title: "What people did", sub: "How many times each thing happened" }, h(Bars, { items: r.events.filter(function (x) { return BUILT_IN.indexOf(x.key) < 0 && PRESSED.indexOf(x.key) < 0; }).slice(0, 8) }))),
        r.week ? h(Card, { title: "When people visit", sub: "Visits by day and time" + (r.zone === "Asia/Dhaka" ? ", Bangladesh time" : ", time zone " + r.zone) }, h(Week, { data: r.week })) : null,
        h("p", { className: "an-foot" }, "Source: Google Analytics. Visitors who block cookies or Analytics are not counted, and the numbers of the last two days can still change a little."));
    }

    // ---------- not connected yet
    function Connect(p) {
      var d = p.data, link = function (href, text) { return h("a", { href: href, target: "_blank", rel: "noreferrer" }, text); }, b = function (t) { return h("b", null, t); };
      if (d.reason === "ask-master") return h("section", { className: "an-c" }, h("h2", null, "Analytics is not ready yet"), h("p", { className: "an-sub", style: { marginTop: "8px" } }, d.message));
      return h("section", { className: "an-c" },
        h("h2", { style: { fontSize: "19px" } }, d.reason === "no-key" ? "Connect Google Analytics" : "Almost there"),
        d.reason === "no-key" ? h("p", { className: "an-sub", style: { marginTop: "6px" } }, "Do this once. After that the numbers appear here by themselves. It is free.") : h("div", { className: "an-warn" }, d.message, d.email ? h("div", { style: { marginTop: "8px" } }, h("code", null, d.email)) : null),
        h("ol", { className: "an-steps" },
          h("li", null, "Open ", link("https://console.cloud.google.com/projectcreate", "Google Cloud"), " with the Google account that owns Analytics and create a project, for example ", b("Sokrio website"), "."),
          h("li", null, "Open the ", link("https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com", "Google Analytics Data API"), " page, check that your project is chosen at the top, and press ", b("Enable"), "."),
          h("li", null, "Open ", link("https://console.cloud.google.com/iam-admin/serviceaccounts", "Service accounts"), ", press ", b("Create service account"), ", name it ", b("sokrio-cms"), " and finish without choosing a role. Open it, then ", b("Keys \u2192 Add key \u2192 Create new key \u2192 JSON"), ". A file is downloaded. Keep it private."),
          h("li", null, "In ", link("https://analytics.google.com/", "Google Analytics"), " open ", b("Admin \u2192 Property access management"), ", press ", b("+ \u2192 Add users"), ", paste the email of the service account and choose ", b("Viewer"), ". If the email stays red, add it with ", link("https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1alpha/properties.accessBindings/create", "Google\u2019s own form"), ": press ", b("API"), " on the right, parent ", h("code", null, "properties/571524802"), ", body ", h("code", { style: { overflowWrap: "anywhere" } }, "{\"user\": \"the email\", \"roles\": [\"predefinedRoles/viewer\"]}"), ", then ", b("Execute"), "."),
          h("li", null, "In Vercel open the project, ", b("Environment Variables"), " (in the menu on the left). Name: ", h("code", null, "GA_SERVICE_ACCOUNT"), ". Value: everything inside the downloaded file. Save, then ", b("Redeploy"), ".")),
        h("div", { style: { marginTop: "20px" } }, h("button", { type: "button", className: "btn btn-primary", onClick: p.onRetry }, "Check again")));
    }

    function AnalyticsPage() {
      var a = auth.useAuth(), token = a.accessToken, live = useState(null), liveErr = useState(null), rep = useState(null), range = useState("7"), busy = useState(false), err = useState(null), off = useState(null), again = useState(0), words = useState(null), wordsErr = useState(null), wordsBusy = useState(false);
      // a login that ran out while the page stayed open is renewed once
      function get(url) {
        return api.x1.get(url).catch(function (e) { if (e && e.status === 401) return a.refreshSession().then(function (t) { if (!t) throw e; return api.x1.get(url); }); throw e; });
      }
      function post(url) {
        return api.x1.post(url, {}).catch(function (e) { if (e && e.status === 401) return a.refreshSession().then(function (t) { if (!t) throw e; return api.x1.post(url, {}); }); throw e; });
      }
      useEffect(function () {
        if (!token) return;
        var stop = false, timer = null, seen = false;
        function tick() {
          clearTimeout(timer);
          if (document.hidden && seen) return;   // nobody is looking: do not ask Google again
          seen = true;
          get("/api/v1/analytics/live").then(function (d) {
            if (stop) return;
            if (d.connected) { live[1](d.live); off[1](null); liveErr[1](null); timer = setTimeout(tick, 30000); } else off[1](d);
          }).catch(function (e) { if (!stop) { liveErr[1](e.message || "no answer"); timer = setTimeout(tick, 60000); } });
        }
        tick(); document.addEventListener("visibilitychange", tick);
        return function () { stop = true; clearTimeout(timer); document.removeEventListener("visibilitychange", tick); };
      }, [!!token, again[0]]);
      useEffect(function () {
        if (!token) return;
        var stop = false; busy[1](true); err[1](null);
        get("/api/v1/analytics/report?range=" + range[0]).then(function (d) { if (!stop) { if (d.connected) rep[1](d.report); else off[1](d); } })
          .catch(function (e) { if (!stop) err[1](e.message || "No answer"); }).then(function () { if (!stop) busy[1](false); });
        return function () { stop = true; };
      }, [!!token, range[0], again[0]]);
      useEffect(function () {
        if (!token) return;
        var stop = false; wordsBusy[1](true); wordsErr[1](null);
        get("/api/v1/analytics/search?range=" + range[0]).then(function (d) { if (!stop) words[1](d); })
          .catch(function (e) { if (!stop) { words[1](null); wordsErr[1](e.message || "No answer"); } }).then(function () { if (!stop) wordsBusy[1](false); });
        return function () { stop = true; };
      }, [!!token, range[0], again[0]]);
      var retry = function () { again[1](again[0] + 1); };
      return h(Shell, { title: "Analytics", subtitle: "Who visits sokrio.com, how they found it and what they look at.", breadcrumbs: [{ label: "Analytics" }],
        actionButton: h("a", { href: "https://analytics.google.com/", target: "_blank", rel: "noreferrer", className: "btn btn-secondary btn-sm" }, "Google Analytics \u2197") },
        h("style", { dangerouslySetInnerHTML: { __html: CSS } }),
        h("div", { className: "an" }, off[0] ? h(Connect, { data: off[0], onRetry: retry }) : [
          h(Live, { key: "l", data: live[0], error: liveErr[0] }),
          h("div", { key: "b", className: "an-bar" }, h(Switch, { label: "Period", value: range[0], onChange: range[1], items: RANGES }), h("div", { className: "an-sub" }, busy[0] ? "Loading\u2026" : rep[0] ? (range[0] === "today" ? "Today so far, next to all of yesterday" : "Compared with " + BEFORE[range[0]]) : "")),
          err[0] ? h("div", { key: "e", className: "an-warn", role: "alert" }, err[0], " ", h("button", { type: "button", className: "btn btn-secondary btn-sm", style: { marginLeft: "8px" }, onClick: retry }, "Try again")) : null,
          rep[0] ? h(Report, { key: "r", data: rep[0], busy: busy[0] }) : err[0] ? null : h("section", { key: "w", className: "an-c an-none" }, "Loading\u2026"),
          h(Search, { key: "g", post: post, data: words[0], error: wordsErr[0], busy: wordsBusy[0], onRetry: retry })
        ]));
    }
  }
}, function (e) { e.O(0, [620, 8, 293, 53, 744], function () { return e(e.s = 8811); }), _N_E = e.O(); }]);
