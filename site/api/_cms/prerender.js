// Puts the text of blog posts, jobs and case studies into the page's own HTML.
//
// The older (Next.js) pages load this text with JavaScript after the page opens, so search engines and AI assistants
// that read only the HTML saw an empty page. seo.js calls this on every save (and tools/apply_seo.js on a computer).
//
// How it fits with the page's own script: the text sits in <div id="sk-pre" data-key="<slug>">. While the page script
// loads the live data it shows exactly this block (skPre() in the page chunks) instead of a "Loading..." spinner, then
// swaps in the working version. The markup below follows that version, so nothing jumps.
"use strict";
const U = require("./util");
const rich = require("./rich");

const e = (s) => U.esc(String(s == null ? "" : s));
const TZ = "Asia/Dhaka";
const day = (d, month) => { const t = new Date(d); return isNaN(t) ? "" : t.toLocaleDateString("en-US", { month: month || "short", day: "numeric", year: "numeric", timeZone: TZ }); };
const none = (v) => v == null || v === "" || v === "None" || v === "null";
// at most 160 letters, cut at a whole word
const short = (d) => (d.length > 160 ? d.slice(0, 160).replace(/\s+\S*$/, "") + "..." : d);
const text = (h) => String(h || "").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]*>?/gm, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();
const byDate = (a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || ""));
const FALLBACK = "/images/blogs/featured-advanced-analytics.webp";

const PERSON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 2l9 5.2v9.6L12 22 3 16.8V7.2L12 2zm0 3.8a3 3 0 100 6 3 3 0 000-6zm-4.8 10.6a5.2 5.2 0 019.6 0L12 19.2l-4.8-2.8z" clip-rule="evenodd"></path></svg>';
const COPY = '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>';

function card(p, tag) {
  return '<a class="blog-grid-card-link" href="/blogs/' + e(p.slug) + '"><article class="blog-grid-card"><img src="' + e(p.featuredImage || FALLBACK) + '" alt="' + e(p.title) +
    '" class="blog-grid-card-img" loading="lazy"><div class="blog-grid-card-content"><' + tag + ' class="blog-grid-card-title">' + e(p.title) + "</" + tag +
    '><div class="blog-grid-card-meta"><span class="blog-grid-meta-author">' + PERSON + e((p.author && p.author.name) || "Sokrio") + "</span></div></div></article></a>";
}

/** one blog post, from the breadcrumb to the related posts */
function postHtml(p, posts) {
  const html = rich.render(p.content || "");
  const cat = p.categories && p.categories.length ? p.categories[0].name : "Distribution & SFA";
  const mins = Math.max(1, Math.ceil(text(html).split(" ").length / 180));
  const author = (p.author && p.author.name) || "";
  const img = !none(p.bannerImage) ? p.bannerImage : !none(p.featuredImage) ? p.featuredImage : FALLBACK;
  const rel = posts.slice().sort(byDate).slice(0, 6).filter((x) => x.slug !== p.slug).slice(0, 3);
  return '<section class="blog-detail-hero"><div class="blog-detail-container">' +
    '<nav class="blog-breadcrumbs" aria-label="Breadcrumb"><a class="blog-breadcrumb-link" href="/">Home</a><span class="blog-breadcrumb-sep">/</span><a class="blog-breadcrumb-link" href="/blogs">Blogs</a><span class="blog-breadcrumb-sep">/</span><span class="blog-breadcrumb-current">' + e(cat) + "</span></nav>" +
    '<div class="blog-detail-meta-pill-row"><span class="blog-detail-category-badge">' + e(cat) + '</span><span class="blogs-dot-divider">•</span><span class="blog-detail-date">' + e(day(p.createdAt)) +
    '</span><span class="blogs-dot-divider">•</span><span class="blog-detail-readtime"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>' + mins + " min read</span></div>" +
    '<h1 class="blog-detail-title">' + e(p.title) + "</h1>" + (none(p.metaDescription) ? "" : '<p class="blog-detail-lead-text">' + e(p.metaDescription) + "</p>") +
    '<div class="blog-detail-author-bar"><div class="blog-detail-author-info"><div class="blog-detail-author-avatar"><img src="/images/footer/logo-vector.svg" alt="Sokrio" width="24" height="24"></div><div><div class="blog-detail-author-name">' + e(author || "Sokrio Editorial Team") +
    '</div><div class="blog-detail-author-role">Enterprise Field Sales Research</div></div></div><div class="blog-detail-share-buttons"><span class="blog-share-label">Share:</span></div></div></div></section>' +
    '<section class="blog-detail-banner-section"><div class="blog-detail-container"><div class="blog-detail-image-frame"><img src="' + e(img) + '" alt="' + e(p.title) + '" class="blog-detail-main-img" fetchpriority="high"></div></div></section>' +
    '<main class="blog-detail-body-section"><div class="blog-detail-container blog-detail-layout-grid"><div class="blog-detail-article-column"><div class="prose-sokrio">' + html + "</div>" +
    (p.tags && p.tags.length ? '<div class="blog-detail-tags-wrap"><span class="blog-detail-tags-title">Tags:</span><div class="blog-detail-tags-list">' + p.tags.map((t) => '<span class="blog-detail-tag-pill">#' + e(t.name || t) + "</span>").join("") + "</div></div>" : "") +
    '</div><aside class="blog-detail-sidebar"><div class="blog-sidebar-cta-card"><div class="blog-sidebar-cta-badge">LIVE DEMO</div><h4 class="blog-sidebar-cta-title">See Sokrio in Action</h4><p class="blog-sidebar-cta-desc">Experience how intelligent SFA, automated route planning, and offline mobile ordering boost your field force productivity.</p><a class="blog-sidebar-cta-btn" href="/contact">Request Free Demo</a></div></aside></div></main>' +
    (rel.length ? '<section class="blog-related-section"><div class="blog-detail-container"><div class="blog-related-header"><span class="blog-related-badge">RECOMMENDED READING</span><h3 class="blog-related-title">Related Insights &amp; Case Studies</h3></div><div class="blogs-grid-container">' + rel.map((x) => card(x, "h4")).join("") + "</div></div></section>" : "");
}

/** the two parts of the Blogs page: the first two posts (big rows) and the rest (cards) */
function blogList(posts) {
  const all = posts.slice().sort(byDate);
  const row = (p, i) => {
    const ex = !none(p.excerpt) ? p.excerpt : text(String(rich.render(p.content || "")).replace(/<h\d[^>]*>[\s\S]*?<\/h\d>/g, " ")).slice(0, 157) + "...";
    return '<article class="blogs-featured-row scroll-reveal  ' + (i % 2 ? "is-dark is-media-first" : "is-light") + '"><div class="blogs-featured-copy"><h2>' + e(p.title) + "</h2><p>" + e(ex) +
      '</p><a class="blogs-featured-read" href="/blogs/' + e(p.slug) + '">Read More<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"></path></svg></a></div><div class="blogs-featured-media"><img src="' +
      e(p.featuredImage || FALLBACK) + '" alt="' + e(p.title) + '"></div></article>';
  };
  return { featured: all.slice(0, 2).map(row).join(""), grid: all.slice(2, 30).filter((p) => !p.featured).map((p) => card(p, "h3")).join("") };
}

const TYPE = (j) => e(String(j.employmentType || "Full Time").replace("_", " "));
/** one job: title, dates and the full description */
function jobHtml(j) {
  const li = (k, v) => (none(v) ? "" : "<li><strong>" + k + ":</strong> " + e(v) + "</li>");
  return '<section class="page-title-header" aria-labelledby="career-job-heading"><img class="page-title-header-bg" src="/images/page-title-header/abstract-background.webp" alt="" aria-hidden="true"><div class="page-title-header-inner"><h1 id="career-job-heading">' + e(j.title) + "</h1><p>" + e(short(text(j.description))) +
    '</p><div class="page-title-header-meta"><div class="career-job-dates"><span>Published: ' + e(day(j.createdAt)) + "</span><span>Deadline: " + e(j.applicationEndDate ? day(j.applicationEndDate) : "Ongoing") + "</span>" + (none(j.salaryRange) ? "" : "<span>Salary: " + e(j.salaryRange) + "</span>") + "</div></div></div></section>" +
    '<section class="career-job-detail" aria-labelledby="career-requirements-heading"><div class="career-job-detail-inner"><h2 id="career-requirements-heading">Job Description &amp; Details</h2><div class="career-job-dynamic-desc">' + (j.description || "<p>No description provided.</p>") + '</div><h2>Job Overview</h2><ul class="career-job-recap">' +
    li("Role", j.title) + li("Department", j.department || "General") + "<li><strong>Employment Type:</strong> " + TYPE(j) + "</li>" + li("Location", j.location || "Dhaka, Bangladesh") + li("Workplace", j.workplace) + li("Salary Range", j.salaryRange) + li("Posted On", day(j.createdAt, "long")) + li("Application Deadline", day(j.applicationEndDate, "long")) + "</ul></div></section>";
}
/** the open jobs on the Careers page */
function jobList(jobs) {
  const open = jobs.filter((j) => j.status === "OPEN");
  if (!open.length) return '<p class="career-empty">There are no open positions right now. Please check back soon.</p>';
  return open.map((j) => { const d = text(j.description); return '<article class="career-job-card"><div class="career-job-main"><h3 style="margin:0 0 4px">' + e(j.title) + "</h3>" + (d ? '<p class="career-job-desc">' + e(short(d)) + "</p>" : "") +
    '<ul class="career-job-tags"><li><span>' + e([j.location, j.workplace].filter((v, i, r) => v && r.indexOf(v) === i).join(" · ") || "Dhaka, Bangladesh") + "</span></li><li><span>" + TYPE(j) + "</span></li><li><span>" + e(j.category || j.department || "General") + '</span></li></ul></div><div class="career-job-cta"><a class="career-apply-link" href="/careers/' + e(j.id) + '">Apply</a><span>' + e(j.applicationEndDate ? "Deadline: " + day(j.applicationEndDate) : "Posted: " + day(j.createdAt)) + "</span></div></article>"; }).join("");
}

/** a case study added in the admin (the five first ones are already written into their pages) */
function caseHtml(c) {
  const p = (h, t) => (none(t) ? "" : "<h2>" + h + "</h2><p>" + e(t) + "</p>");
  return '<section class="results-detail-hero"><div class="results-detail-hero-inner"><nav class="results-detail-breadcrumb" aria-label="Breadcrumb"><a class="results-breadcrumb-link" href="/">Home</a><span class="results-breadcrumb-sep">/</span><a class="results-breadcrumb-link" href="/results">Results</a><span class="results-breadcrumb-sep">/</span><span class="results-breadcrumb-current">' + e(c.metric) +
    '</span></nav><div class="results-detail-industry-pill-wrap"><span class="results-detail-industry-pill">Industry: ' + e(c.industry) + '</span></div><h1 class="results-detail-title">' + e(c.metric) + ': <span class="results-detail-title-highlight">' + e(c.subtitle) + '</span></h1><p class="results-detail-lead">' + e((c.paragraphs || [])[0]) + "</p></div></section>" +
    '<section class="results-detail-body-section"><div class="blog-detail-container"><div class="prose-sokrio">' + p("Client Background &amp; Market Profile", c.clientBackground) + p("The Challenge", c.challenge) + p("The Sokrio DMS Solution", c.solution) +
    ((c.results || []).length ? "<h2>Proven Measurable Impact</h2><ul>" + c.results.map((r) => "<li>" + e(r) + "</li>").join("") + "</ul>" : "") + "</div></div></section>";
}

// ---------- putting it into a page
const box = (id, key, inner) => '<div id="' + id + '" data-key="' + e(key) + '" style="display:contents"><!--sk-->' + inner + "<!--/sk--></div>";
const boxRe = (id) => new RegExp('<div id="' + id + '" data-key="[^"]*" style="display:contents"><!--sk-->[\\s\\S]*?<!--/sk--></div>');
function detail(html, key, inner) {
  const b = box("sk-pre", key, inner);
  if (boxRe("sk-pre").test(html)) return html.replace(boxRe("sk-pre"), () => b);
  const spin = /<div class="blog-detail-loading-container">[\s\S]*?<\/p><\/div>/;
  if (spin.test(html)) return html.replace(spin, () => b);
  const i = html.indexOf("</header>"), j = html.indexOf('<footer id="footer"');
  return i < 0 || j < i ? html : html.slice(0, i + 9) + b + html.slice(j);
}
function lists(html, path, items) {
  const put = (h, id, open, close, inner) => {
    if (boxRe(id).test(h)) return h.replace(boxRe(id), () => box(id, "1", inner));
    const i = h.indexOf(open); if (i < 0) return h;
    const a = i + open.length, z = h.indexOf(close, a);
    return z < 0 ? h : h.slice(0, a) + box(id, "1", inner) + h.slice(z);
  };
  if (path === "/blogs") {
    const L = blogList(items.posts);
    html = put(html, "sk-feat", '<section class="blogs-featured" aria-label="Featured articles">', "</section>", L.featured);
    return put(html, "sk-grid", '<div class="blogs-grid-container scroll-reveal-stagger ">', "</div></section>", L.grid);
  }
  if (path === "/careers") return put(html, "sk-jobs", '<div class="career-job-list scroll-reveal-stagger ">', "</div></div></section>", jobList(items.jobs));
  return html;
}

module.exports = { postHtml, jobHtml, caseHtml, detail, lists };
