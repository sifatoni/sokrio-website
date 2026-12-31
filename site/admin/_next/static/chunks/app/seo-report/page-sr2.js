/*
 * Admin -> SEO Report. Written by hand (not built by Next.js), in the same form as the Analytics page.
 * Data: /api/v1/seo-report (api/_cms/report.js makes the report every month and emails it).
 * This folder is cached for a year: after a change give the file a new name (page-sr3.js ...) and change it in
 * admin/seo-report/index.html and admin/seo-report/__rsc.txt too.
 */
(self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([[8820], {
  8821: function (e, t, r) { Promise.resolve().then(r.bind(r, 8822)); },
  8822: function (e, t, r) {
    "use strict";
    r.r(t); r.d(t, { default: function () { return ReportPage; } });
    var React = r(7653), auth = r(5381), api = r(7322), Shell = r(1460).Z;
    var h = React.createElement, useState = React.useState, useEffect = React.useEffect;

    var CSS = "\
.sr{--sr-1:#0ea5e9;--sr-grid:rgba(148,163,184,.16);--sr-up:#34d399;--sr-down:#f87171;--sr-note:#fbbf24;display:flex;flex-direction:column;gap:20px;color:var(--text-primary)}\
[data-theme=light] .sr{--sr-1:#0284c7;--sr-grid:#e6ebf2;--sr-up:#047857;--sr-down:#b91c1c;--sr-note:#8a5300}\
.sr *{box-sizing:border-box}.sr-c{background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:14px;padding:20px 22px;min-width:0}\
.sr h2{font-size:15px;line-height:1.35;margin:0}.sr-q{color:var(--text-muted);font-size:12.5px;line-height:1.5;margin-top:2px}.sr-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;flex-wrap:wrap}\
.sr-bar{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;flex-wrap:wrap}.sr-pick{display:flex;align-items:center;gap:12px 16px;flex-wrap:wrap}\
.sr select{font:inherit;font-size:15px;font-weight:600;color:var(--text-primary);background-color:var(--bg-card);border:1px solid var(--border-subtle);border-radius:10px;padding:10px 14px;min-width:200px;cursor:pointer}.sr option{color:#0f172a;background:#fff}\
.sr button:focus-visible,.sr a:focus-visible,.sr select:focus-visible{outline:2px solid var(--border-focus);outline-offset:2px}\
.sr-s{font-size:13.5px;line-height:1.55;color:var(--text-secondary)}.sr-s b{color:var(--text-primary)}\
.sr-tiles{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}.sr-tile{padding:16px 18px}.sr-tile .l{font-size:12.5px;font-weight:600;line-height:1.35;color:var(--text-secondary)}.sr-tile .v{font-family:var(--font-body);font-size:28px;font-weight:700;letter-spacing:-.02em;line-height:1.2;margin:6px 0 2px;white-space:nowrap}.sr-tile .d{font-size:12.5px;line-height:1.4;font-weight:600;color:var(--text-muted)}\
.sr .up{color:var(--sr-up)}.sr .down{color:var(--sr-down)}.sr .note{color:var(--sr-note)}\
.sr-say{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:9px;max-width:78ch}.sr-say li{font-size:15px;line-height:1.55;color:var(--text-secondary);padding-left:14px;border-left:2px solid var(--sr-1)}\
.sr-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}\
.sr-todo{margin:0;padding:0;list-style:none;counter-reset:s;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 32px}.sr-todo li{counter-increment:s;position:relative;padding-left:40px;font-size:14px;line-height:1.55;color:var(--text-secondary);overflow-wrap:anywhere}.sr-todo li:before{content:counter(s);position:absolute;left:0;top:0;width:27px;height:27px;border-radius:50%;background:rgba(14,165,233,.14);color:var(--t-38bdf8);font-weight:700;font-size:13px;display:grid;place-items:center}.sr-todo b{display:block;color:var(--text-primary)}\
.sr-seg{display:inline-flex;padding:4px;gap:2px;border-radius:11px;border:1px solid var(--border-subtle)}.sr-seg button{border:0;background:none;color:var(--text-secondary);font:inherit;font-size:12.5px;font-weight:600;padding:6px 12px;border-radius:8px;cursor:pointer}.sr-seg button[aria-pressed=true]{background:#0369a1;color:#fff}\
.sr table{width:100%;border-collapse:collapse;font-size:13.5px}.sr th{font-size:12px;font-weight:600;color:var(--text-muted);text-align:right;padding:0 0 8px 12px}.sr td{padding:9px 0 9px 12px;border-top:1px solid var(--sr-grid);text-align:right;font-variant-numeric:tabular-nums;vertical-align:top;white-space:nowrap}.sr th:first-child,.sr td:first-child{text-align:left;padding-left:0;white-space:normal;overflow-wrap:anywhere}.sr a.t:hover{text-decoration:underline}.sr td small{font-size:12px;margin-left:5px}\
.sr-l{list-style:none;margin:0;padding:0}.sr-l li{padding:10px 0;border-top:1px solid var(--sr-grid);font-size:13.5px;line-height:1.5}.sr-l li:first-child{border-top:0;padding-top:0}.sr-l span{display:block;color:var(--text-secondary)}\
.sr-ck li{display:grid;grid-template-columns:76px minmax(0,1fr);gap:12px}.sr-ck i{font-style:normal;font-weight:700;font-size:12.5px;line-height:20px}\
.sr-h{display:flex;align-items:flex-end;gap:14px;height:190px}.sr-h div{flex:1 1 0;max-width:110px;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;font-size:12px;color:var(--text-muted);text-align:center}.sr-h b{color:var(--text-primary);font-size:13.5px;margin-bottom:5px}.sr-h i{display:block;width:100%;max-width:46px;background:var(--sr-1);border-radius:4px 4px 0 0;min-height:2px}.sr-h span{padding-top:7px;border-top:1px solid var(--sr-grid);width:100%}\
.sr-none{color:var(--text-muted);font-size:13.5px;line-height:1.55}.sr-warn{border-left:3px solid #f59e0b;padding:10px 14px;background:rgba(245,158,11,.1);border-radius:0 10px 10px 0;font-size:14px;line-height:1.5}.sr-good{border-left-color:#10b981;background:rgba(16,185,129,.1)}\
@media(max-width:1280px){.sr-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}\
@media(max-width:860px){.sr{gap:14px}.sr-c{padding:16px}.sr-tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sr-tile .v{font-size:24px}.sr-two,.sr-todo{grid-template-columns:minmax(0,1fr);gap:14px}.sr select,.sr-pick{width:100%}.sr-bar .btn{width:100%}.sr-seg button{padding:9px 14px}.sr-h{gap:6px}}";

    function num(n) { return Math.round(n || 0).toLocaleString("en-GB"); }
    function one(x) { return x ? x.toFixed(1) : "\u2013"; }
    function many(n, a, b) { return num(n) + " " + (n === 1 ? a : b); }
    function day(d) { return new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); }
    function when(t) { return new Date(t).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka" }).replace(" at ", ", "); }
    function Link(p) { return h("a", { className: "t", href: "https://sokrio.com" + p.path, target: "_blank", rel: "noreferrer" }, p.name); }
    function Card(p) { return h("section", { className: "sr-c" }, h("div", { className: "sr-hd" }, h("div", null, h("h2", null, p.title), p.sub && h("div", { className: "sr-q" }, p.sub)), p.right || null), p.children); }
    function Tile(p) {
      var c = p.change;
      return h("div", { className: "sr-c sr-tile" }, h("div", { className: "l" }, p.name), h("div", { className: "v" }, p.value),
        c != null ? h("div", { className: "d " + (c > 0 ? "up" : c < 0 ? "down" : "") }, c > 0 ? "\u25b2 " + c + "% vs " + p.prev : c < 0 ? "\u25bc " + -c + "% vs " + p.prev : "Same as in " + p.prev) : h("div", { className: "d" }, p.note || "Nothing to compare yet"));
    }

    function Found(p) {
      var by = useState("words"), s = p.data, words = by[0] === "words", list = s[by[0]];
      return h(Card, { title: "What people typed and opened in Google", sub: "Place = where we stood on average, 1 is the top. The arrow shows the change from the month before.",
        right: h("div", { className: "sr-seg", role: "group", "aria-label": "Words or pages" }, [["words", "Words"], ["pages", "Pages"]].map(function (x) { return h("button", { key: x[0], type: "button", "aria-pressed": by[0] === x[0], onClick: function () { by[1](x[0]); } }, x[1]); })) },
        list.length ? h("table", null, h("thead", null, h("tr", null, [words ? "Words" : "Page", "Clicks", "Shown", "Place"].map(function (x) { return h("th", { key: x, scope: "col" }, x); }))),
          h("tbody", null, list.map(function (x, i) {
            var d = words && x.was != null ? x.was - x.place : 0;
            return h("tr", { key: i }, h("td", null, words ? x.name : h(Link, x)), h("td", null, num(x.clicks)), h("td", null, num(x.seen)),
              h("td", null, one(x.place), Math.abs(d) >= 0.5 ? h("small", { className: d > 0 ? "up" : "down" }, (d > 0 ? "\u25b2 " : "\u25bc ") + Math.abs(d).toFixed(1)) : null));
          }))) : h("p", { className: "sr-none" }, "Google has no words or pages to show for this month yet."),
        words && s.brand && s.brand.hidden ? h("p", { className: "sr-q", style: { marginTop: "12px" } }, many(s.brand.hidden, "click has", "clicks have") + " no word here: Google hides rare words to protect people\u2019s privacy.") : null);
    }

    function History(p) {
      var max = Math.max.apply(null, p.items.map(function (x) { return x.value; })) || 1;
      return h("div", { className: "sr-h" }, p.items.map(function (x) {
        return h("div", { key: x.month }, h("b", null, num(x.value)), h("i", { "aria-hidden": "true", style: { height: Math.max(x.value / max * 72, 1) + "%" } }),
          h("span", null, new Date(x.month + "-01T00:00:00Z").toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })));
      }));
    }

    function Report(p) {
      var r = p.data, s = r.search.data && r.search.data.now.days ? r.search.data : null, v = r.visits.data && !r.visits.data.empty ? r.visits.data : null, i = r.index.data, w = r.site.data;
      var moves = s ? s.up.concat(s.down) : [], STATE = { ok: ["OK", "up"], note: ["Note", "note"], bad: ["Problem", "down"] };
      return h(React.Fragment, null,
        h("div", { className: "sr-tiles" },
          h(Tile, { prev: r.prev, name: "Clicks from Google", value: s ? num(s.now.clicks) : "\u2013", change: s ? s.change.clicks : null, note: s ? null : "Not read" }),
          h(Tile, { prev: r.prev, name: "Times shown in Google", value: s ? num(s.now.seen) : "\u2013", change: s ? s.change.seen : null, note: s ? null : "Not read" }),
          h(Tile, { prev: r.prev, name: "Average place in Google", value: s ? one(s.now.place) : "\u2013", note: s && s.before && s.before.days >= 7 && s.before.place ? "Was " + one(s.before.place) + ". Lower is better" : "1 is the top" }),
          h(Tile, { prev: r.prev, name: "Visits from search", value: v ? num(v.organic.visits) : "\u2013", change: v ? v.change.organic : null, note: v ? null : "Not read" }),
          h(Tile, { prev: r.prev, name: "Contact forms from search", value: v ? num(v.organic.leads) : "\u2013", change: v ? v.change.organicLeads : null, note: v ? num(v.all.leads) + " in all" : "Not read" }),
          h(Tile, { prev: r.prev, name: "Pages in Google", value: i ? i.inside + " of " + i.asked : "\u2013", note: i ? (i.missing.length ? many(i.missing.length, "page", "pages") + " missing" : "All of them") : "Not read" })),
        h(Card, { title: "In short" }, h("ul", { className: "sr-say" }, r.say.map(function (x, n) { return h("li", { key: n }, x); }))),
        r.todo.length ? h(Card, { title: "What to do next" }, h("ol", { className: "sr-todo" }, r.todo.map(function (x, n) { return h("li", { key: n }, h("b", null, x.title), x.text); }))) : null,
        s ? h("div", { className: "sr-two" }, h(Found, { data: s }),
          h("div", { style: { display: "flex", flexDirection: "column", gap: "20px", minWidth: 0 } },
            s.history.length > 1 ? h(Card, { title: "Clicks from Google, month by month" }, h(History, { items: s.history.map(function (x) { return { month: x.month, value: x.clicks }; }) })) : null,
            h(Card, { title: "Words that moved", sub: "Shown at least 10 times in both months" }, moves.length ? h("table", null, h("tbody", null, moves.map(function (x, n) { return h("tr", { key: n }, h("td", null, x.name), h("td", null, one(x.was) + " \u2192 " + one(x.place)), h("td", { className: x.by > 0 ? "up" : "down" }, (x.by > 0 ? "\u25b2 " : "\u25bc ") + Math.abs(x.by).toFixed(1))); }))) : h("p", { className: "sr-none" }, "No word moved two places or more, or there is no earlier month to compare with.")),
            v && v.landing.length ? h(Card, { title: "First page visitors from search opened", sub: "Visits, from Google Analytics" }, h("table", null, h("tbody", null, v.landing.map(function (x, n) { return h("tr", { key: n }, h("td", null, h(Link, x)), h("td", null, num(x.value))); })))) : null)) : null,
        h("div", { className: "sr-two" },
          h(Card, { title: "Pages that are not in Google yet", sub: i ? "Google was asked about " + i.asked + " of " + i.total + " pages" : null }, !i ? h("p", { className: "sr-none" }, r.index.why) : i.missing.length ? h("ul", { className: "sr-l" }, i.missing.map(function (x) { return h("li", { key: x.path }, h(Link, x), h("span", null, x.why)); })) : h("p", { className: "sr-none" }, "None. Every page Google was asked about is in Google.")),
          h(Card, { title: "Faults on the website", sub: w ? w.opened + " pages and " + w.links + " linked addresses were opened" : null }, !w ? h("p", { className: "sr-none" }, r.site.why) : w.faults.length + w.hints.length ? h("ul", { className: "sr-l" }, w.faults.concat(w.hints).slice(0, 20).map(function (x, n) { return h("li", { key: n }, h(Link, x), h("span", null, x.what)); })) : h("p", { className: "sr-none" }, "None found.")),
          r.posts.length ? h(Card, { title: "New articles in this month" }, h("ul", { className: "sr-l" }, r.posts.map(function (x) { return h("li", { key: x.path }, h(Link, { path: x.path, name: x.title }), h("span", null, day(x.day))); }))) : null),
        h(Card, { title: "How these numbers were checked", sub: "Every number comes straight from Google or from opening the website, and is compared with a second count." }, h("ul", { className: "sr-l sr-ck" }, r.checks.map(function (x) { return h("li", { key: x.name }, h("i", { className: STATE[x.state][1] }, STATE[x.state][0]), h("div", null, h("b", null, x.name), h("span", null, x.text))); }))),
        h("p", { className: "sr-q" }, "Sources: Google Search Console, Google Analytics and the website itself. Changes compare the average day of each month, so long and short months are fair. Made on " + when(r.at) + "."));
    }

    function ReportPage() {
      var a = auth.useAuth(), token = a.accessToken, info = useState(null), month = useState(null), rep = useState(null), err = useState(null), again = useState(0), msg = useState(null), sending = useState(false);
      // a login that ran out while the page stayed open is renewed once
      function call(how) { return how().catch(function (e) { if (e && e.status === 401) return a.refreshSession().then(function (t) { if (!t) throw e; return how(); }); throw e; }); }
      useEffect(function () {
        if (!token) return;
        call(function () { return api.x1.get("/api/v1/seo-report"); }).then(function (d) {
          info[1](d); if (!month[0]) { var sent = d.reports.filter(function (x) { return x.sentAt; })[0]; month[1]((sent || d.reports[0] || {}).month || null); }
        }).catch(function (e) { err[1](e.message || "No answer"); });
      }, [!!token, again[0]]);
      useEffect(function () {
        if (!token || !month[0]) return;
        var stop = false; rep[1](null); err[1](null);
        call(function () { return api.x1.get("/api/v1/seo-report/" + month[0]); }).then(function (d) { if (!stop) rep[1](d.report); }).catch(function (e) { if (!stop) err[1](e.message || "No answer"); });
        return function () { stop = true; };
      }, [!!token, month[0], again[0]]);
      var d = info[0], r = rep[0];
      function mail() {
        if (!window.confirm("Send the report for " + r.name + (r.soFar ? " (so far)" : "") + " to " + d.to.join(" and ") + "?")) return;
        sending[1](true); msg[1](null);
        call(function () { return api.x1.post("/api/v1/seo-report/" + month[0] + "/send", {}); }).then(function (x) { msg[1]([true, x.message]); again[1](again[0] + 1); }).catch(function (e) { msg[1]([false, e.message || "The email was not sent."]); }).then(function () { sending[1](false); });
      }
      return h(Shell, { title: "SEO Report", subtitle: "How sokrio.com did in Google, month by month.", breadcrumbs: [{ label: "SEO Report" }] },
        h("style", { dangerouslySetInnerHTML: { __html: CSS } }),
        h("div", { className: "sr" },
          d ? h("div", { className: "sr-bar" },
            h("div", { className: "sr-pick" },
              h("select", { "aria-label": "Month", value: month[0] || "", onChange: function (e) { msg[1](null); month[1](e.target.value); } }, d.reports.map(function (x) { return h("option", { key: x.month, value: x.month }, x.name + (x.soFar ? " (so far)" : "")); })),
              h("div", { className: "sr-s" }, r && r.sentAt ? h("div", null, "Emailed on " + when(r.sentAt), r.finalAt ? ". Final numbers since " + when(r.finalAt).split(",")[0] + "." : ". Final numbers follow on the 5th.") : null,
                h("div", null, "Next email: ", h("b", null, day(d.next.day)), ", about 8 am, for " + d.next.name + ", to " + d.to.join(" and ") + "."),
                h("div", null, d.auto ? "The automatic check last ran on " + when(d.auto.at) + (d.auto.ok ? "." : ": " + d.auto.did + ".") : "The automatic check has not run yet."))),
            d.master && r ? h("button", { type: "button", className: "btn btn-secondary btn-sm", disabled: sending[0] || !d.mailReady, onClick: mail }, sending[0] ? "Sending\u2026" : "Send by email now") : null) : null,
          d && !d.mailReady ? h("div", { className: "sr-warn" }, "Email is not set up yet (SMTP_USER and SMTP_PASS in Vercel), so the report cannot be sent.") : null,
          msg[0] ? h("div", { className: "sr-warn" + (msg[0][0] ? " sr-good" : ""), role: "status" }, msg[0][1]) : null,
          err[0] ? h("div", { className: "sr-warn", role: "alert" }, err[0], " ", h("button", { type: "button", className: "btn btn-secondary btn-sm", style: { marginLeft: "8px" }, onClick: function () { again[1](again[0] + 1); } }, "Try again"))
            : r ? h(Report, { key: r.month + r.at, data: r }) : h("section", { className: "sr-c sr-none", "aria-live": "polite" }, "Reading Google and opening every page of the website. For a month that is not finished this takes up to a minute.")));
    }
  }
}, function (e) { e.O(0, [620, 8, 293, 53, 744], function () { return e(e.s = 8821); }), _N_E = e.O(); }]);
