// The monthly SEO report as an email: { subject, html, text }. Tables and inline styles only, because mail programs know little else.
"use strict";
const SITE = "https://sokrio.com", ADMIN = SITE + "/admin/seo-report";
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n0 = (x) => Math.round(x || 0).toLocaleString("en-GB"), n1 = (x) => (x ? x.toFixed(1) : "-");
const many = (n, one, more) => n0(n) + " " + (n === 1 ? one : more);
const INK = "#0f1a20", SOFT = "#53626b", LINE = "#dfe6ea", BLUE = "#00698f", UP = "#04724d", DOWN = "#b3261e";
const FONT = "font-family:Arial,Helvetica,sans-serif;";
const day = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function tiles(r) {
  const s = r.search.data, v = r.visits.data && !r.visits.data.empty ? r.visits.data : null, i = r.index.data, t = [];
  if (s && s.now.days) t.push(["Clicks from Google", n0(s.now.clicks), s.change.clicks], ["Times shown in Google", n0(s.now.seen), s.change.seen], ["Average place in Google", n1(s.now.place), null, s.before && s.before.days >= 7 && s.before.place ? "was " + n1(s.before.place) + " (lower is better)" : "1 is the top"]);
  if (v) t.push(["Visits from search", n0(v.organic.visits), v.change.organic], ["Contact forms from search", n0(v.organic.leads), v.change.organicLeads, many(v.all.leads, "form", "forms") + " in all"]);
  if (i) t.push(["Pages in Google", i.inside + " of " + i.asked, null, i.missing.length ? many(i.missing.length, "page", "pages") + " missing" : "all of them"]);
  return t.map(([name, value, change, note]) => ({ name, value, change, note: change != null ? change > 0 ? "▲ " + change + "% vs " + r.prev : change < 0 ? "▼ " + -change + "% vs " + r.prev : "same as in " + r.prev : note || "no earlier month to compare" }));
}

function email(r) {
  const s = r.search.data && r.search.data.now.days ? r.search.data : null, v = r.visits.data && !r.visits.data.empty ? r.visits.data : null, i = r.index.data, w = r.site.data, T = tiles(r);
  const title = "SEO Report: " + r.name + (r.soFar ? " (so far)" : "");
  const c = s && s.change.clicks, subject = "Sokrio " + title + (s ? ", " + many(s.now.clicks, "click", "clicks") + " from Google" + (c ? " (" + (c > 0 ? "+" : "") + c + "%)" : "") : "");
  const link = (path, name) => "<a href=\"" + esc(SITE + path) + "\" style=\"color:" + BLUE + ";text-decoration:none\">" + esc(name) + "</a>";
  const head = (t, sub) => "<tr><td style=\"" + FONT + "padding:30px 28px 0;font-size:18px;line-height:24px;font-weight:bold;color:" + INK + "\">" + esc(t) + (sub ? "<div style=\"font-size:13px;line-height:19px;font-weight:normal;color:" + SOFT + ";padding-top:3px\">" + esc(sub) + "</div>" : "") + "</td></tr>";
  const block = (html) => "<tr><td style=\"" + FONT + "padding:12px 28px 0;font-size:14px;line-height:21px;color:" + INK + "\">" + html + "</td></tr>";
  const cell = (x, right, th) => "<td align=\"" + (right ? "right" : "left") + "\" style=\"" + FONT + "padding:8px " + (right ? "0 8px 10px" : "0") + ";border-bottom:1px solid " + LINE + ";font-size:" + (th ? "12px" : "14px") + ";line-height:20px;color:" + (th ? SOFT : INK) + (right ? ";white-space:nowrap" : "") + "\">" + x + "</td>";
  const table = (heads, rows) => block("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\"><tr>" + heads.map((h, n) => cell(esc(h), n > 0, true)).join("") + "</tr>" + rows.map((l) => "<tr>" + l.map((x, n) => cell(x, n > 0)).join("") + "</tr>").join("") + "</table>");
  const list = (items) => block(items.map((x) => "<div style=\"padding:0 0 9px\">" + x + "</div>").join(""));
  const place = (x) => esc(n1(x.place)) + (x.was != null && Math.abs(x.was - x.place) >= 0.5 ? " <span style=\"font-size:12px;color:" + (x.was > x.place ? UP : DOWN) + "\">" + (x.was > x.place ? "▲" : "▼") + " " + Math.abs(x.was - x.place).toFixed(1) + "</span>" : "");
  const STATE = { ok: ["OK", UP], note: ["Note", "#8a5300"], bad: ["Problem", DOWN] };
  const body = [];
  body.push("<tr><td style=\"padding:26px 28px 0\"><img src=\"" + SITE + "/assets/new/sokrio-logo-colour.png\" width=\"160\" height=\"41\" alt=\"SOKRIO\" style=\"display:block;border:0;margin-left:-8px;" + FONT + "font-size:20px;font-weight:bold;color:" + BLUE + "\"></td></tr>");
  body.push("<tr><td style=\"" + FONT + "padding:18px 28px 0;font-size:25px;line-height:31px;font-weight:bold;color:" + INK + "\">" + esc(title) + "</td></tr>");
  body.push("<tr><td style=\"" + FONT + "padding:12px 28px 0;font-size:15px;line-height:23px;color:" + INK + "\">" + r.say.map((x) => "<div style=\"padding:0 0 7px\">" + esc(x) + "</div>").join("") + "</td></tr>");
  if (T.length) {
    let g = "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\">";
    for (let k = 0; k < T.length; k += 2) g += "<tr>" + [T[k], T[k + 1]].map((t, n) => (t ? "<td width=\"50%\" valign=\"top\" style=\"" + FONT + "padding:13px 10px 13px " + (n ? "14px" : "0") + ";border-top:1px solid " + LINE + "\"><div style=\"font-size:13px;line-height:18px;color:" + SOFT + "\">" + esc(t.name) + "</div><div style=\"font-size:26px;line-height:34px;font-weight:bold;color:" + INK + "\">" + esc(t.value) + "</div><div style=\"font-size:12px;line-height:17px;color:" + (t.change > 0 ? UP : t.change < 0 ? DOWN : SOFT) + "\">" + esc(t.note) + "</div></td>" : "<td width=\"50%\" style=\"border-top:1px solid " + LINE + "\">&nbsp;</td>")).join("") + "</tr>";
    body.push(block(g + "</table>"));
  }
  if (r.todo.length) body.push(head("What to do next"), list(r.todo.map((x, n) => "<b>" + (n + 1) + ". " + esc(x.title) + "</b><br><span style=\"color:" + SOFT + "\">" + esc(x.text) + "</span>")));
  if (s && s.words.length) body.push(head("Words people typed in Google", "Place = where we stood on average. The arrow shows the change from the month before."), table(["Word", "Clicks", "Shown", "Place"], s.words.slice(0, 8).map((x) => [esc(x.name), n0(x.clicks), n0(x.seen), place(x)])));
  if (s && s.pages.length) body.push(head("Pages people opened from Google"), table(["Page", "Clicks", "Shown", "Place"], s.pages.slice(0, 6).map((x) => [link(x.path, x.name), n0(x.clicks), n0(x.seen), esc(n1(x.place))])));
  if (i && i.missing.length) body.push(head("Pages that are not in Google yet"), table(["Page", "Why"], i.missing.slice(0, 8).map((x) => [link(x.path, x.name), "<span style=\"white-space:normal\">" + esc(x.why) + "</span>"])), i.missing.length > 8 ? block("<span style=\"color:" + SOFT + "\">and " + (i.missing.length - 8) + " more in the admin</span>") : "");
  if (w && w.faults.length) body.push(head("Faults on the website"), list(w.faults.slice(0, 6).map((x) => link(x.path, x.name) + "<br><span style=\"color:" + SOFT + "\">" + esc(x.what) + "</span>")));
  if (r.posts.length) body.push(head("New articles in this month"), list(r.posts.map((x) => link(x.path, x.title) + " <span style=\"color:" + SOFT + "\">" + esc(day(x.day)) + "</span>")));
  body.push(head("How these numbers were checked"), table(["Check", "Result"], r.checks.map((x) => ["<b>" + esc(x.name) + "</b><br><span style=\"font-size:13px;line-height:19px;color:" + SOFT + "\">" + esc(x.text) + "</span>", "<b style=\"font-size:13px;color:" + STATE[x.state][1] + "\">" + STATE[x.state][0] + "</b>"])));
  body.push("<tr><td style=\"padding:28px 28px 0\"><table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\"><tr><td bgcolor=\"" + BLUE + "\" style=\"border-radius:8px\"><a href=\"" + ADMIN + "\" style=\"" + FONT + "display:inline-block;padding:13px 22px;font-size:15px;line-height:20px;font-weight:bold;color:#ffffff;text-decoration:none\">Open the full report</a></td></tr></table></td></tr>");
  body.push("<tr><td style=\"" + FONT + "padding:22px 28px 28px;font-size:12px;line-height:18px;color:" + SOFT + "\">Sources: Google Search Console, Google Analytics and the website itself. Changes compare the average day of each month, so long and short months are fair. This email is sent by itself on the 1st of every month.</td></tr>");
  const html = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"color-scheme\" content=\"light\"><title>" + esc(title) + "</title></head><body style=\"margin:0;padding:0;background:#eef2f4\"><div style=\"display:none;max-height:0;overflow:hidden\">" + esc(r.say[0] || "") + "</div><table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" bgcolor=\"#eef2f4\"><tr><td align=\"center\" style=\"padding:20px 8px\"><table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" bgcolor=\"#ffffff\" style=\"max-width:640px;border-radius:12px\">" + body.join("") + "</table></td></tr></table></body></html>";

  const L = [title, "", ...r.say, "", ...T.map((t) => t.name + ": " + t.value + " (" + t.note + ")")], sec = (h, l) => { if (l.length) L.push("", h.toUpperCase(), ...l); };
  sec("What to do next", r.todo.map((x, n) => (n + 1) + ". " + x.title + ". " + x.text));
  if (s) { sec("Words people typed in Google", s.words.slice(0, 8).map((x) => "- " + x.name + ": " + n0(x.clicks) + " clicks, shown " + n0(x.seen) + ", place " + n1(x.place))); sec("Pages people opened from Google", s.pages.slice(0, 6).map((x) => "- " + x.name + ": " + n0(x.clicks) + " clicks, shown " + n0(x.seen))); }
  if (i) sec("Pages that are not in Google yet", i.missing.slice(0, 8).map((x) => "- " + x.name + ": " + x.why));
  if (w) sec("Faults on the website", w.faults.slice(0, 6).map((x) => "- " + x.name + ": " + x.what));
  sec("New articles in this month", r.posts.map((x) => "- " + x.title));
  sec("How these numbers were checked", r.checks.map((x) => "- [" + STATE[x.state][0] + "] " + x.name + ": " + x.text));
  L.push("", "The full report: " + ADMIN);
  return { subject, html, text: L.join("\n") };
}

module.exports = { email };
