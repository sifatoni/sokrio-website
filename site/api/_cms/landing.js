// Pages about one job or one group of customers ("Secondary sales tracking", "Field force tracking", "Industries").
// The words are here; the frame (header, footer, styles) comes from the DMS page. Facts: only what the DMS, Home, Pricing
// and Results pages already say about Sokrio. The questions at the end are filled in once and then belong to Admin -> SEO.
"use strict";

const L = (href, text) => '<a class="sf-l" href="' + href + '">' + text + "</a>";
const CASES = {
  visits: ["89%", "more efficient market visits", "Edible oil and rice", "/results/market-visit-efficiency"],
  time: ["30%", "more time in every shop", "Edible oil", "/results/shop-visit-time"],
  ta: ["75%", "lower travel allowance bills", "Lubricants", "/results/ta-bill-reduction"],
  sales: ["20%", "more sales", "Dairy and food", "/results/sales-increase"],
  work: ["7", "businesses moved to field-first work", "Group of companies", "/results/working-efficiency"]
};

const PAGES = {
  "/secondary-sales-tracking": {
    name: "Secondary Sales Tracking",
    title: "Secondary Sales Tracking Software for FMCG | Sokrio",
    description: "Track secondary sales and distributor stock live. Sokrio records every order from distributor to shop, so you see what really sells, where and when.",
    eyebrow: "Secondary sales tracking", h1: "See what sells after the stock leaves your warehouse",
    lead: "Primary sales tell you what your distributors bought. Sokrio tracks secondary sales, the orders shops place with your distributors, so you know what the market is really buying.",
    body: (k) =>
      k.sec(k.head("Primary, secondary and tertiary sales", "Three numbers that often get mixed up. Only one shows how your distributors sell to shops.") +
        k.table(["", "Primary sales", "Secondary sales", "Tertiary sales"], [
          ["Who sells to whom", "Company to distributor", "Distributor to shop", "Shop to consumer"],
          ["Where it is recorded", "Your ERP or accounts", "A distribution management system", "The shop's own sales book or POS, if there is one"],
          ["What it tells you", "How much stock distributors took", "Which products shops really order, and where", "What people finally buy"],
          ["What it hides", "Stock that is sitting at the distributor", "What is still on the shop's shelf", "Usually not available in small shops"]
        ]) + '<p class="sf-note">More terms are explained in our ' + L("/glossary", "distribution glossary") + ".</p>") +
      k.sec(k.head("What you miss with primary sales alone", "Your invoices can look healthy while the market slows down.") +
        k.cards([
          ["Stock that does not move", "A distributor can take a large delivery at month end and sell it slowly. In your books it is already a sale."],
          ["Shops you are losing", "A shop that stops ordering does not appear in primary sales. You find out when the distributor orders less."],
          ["Empty shelves", "One distributor runs out while another holds too much, and head office hears about it days later."],
          ["Offers that do not reach shops", "Without shop-level orders you cannot tell whether a trade promotion changed what shops buy."]
        ]), true) +
      k.sec(k.head("How Sokrio records secondary sales", "The numbers come from the daily work itself. Nobody fills in an extra report.") +
        k.steps([
          ["Order at the shop", "The sales representative takes the order on the phone, online or offline."],
          ["Invoice", "The order goes to the distributor, who approves and invoices it in the same system."],
          ["Delivery", "Dispatch and delivery are recorded, including returns."],
          ["Stock updates", "Returns and claims flow back into the distributor's stock and ledger."],
          ["You see it live", "Sales by channel, territory and product, next to the stock at each distributor."]
        ])) +
      k.sec(k.head("What you can see", "") +
        k.cards([
          ["Live distributor stock", "Know which distributor is running low, on which products, before shops run out."],
          ["Sales by channel", "Compare grocery, wholesale, modern trade and pharmacy on one dashboard."],
          ["Targets and achievement", "Follow targets during the month, by territory and by sales representative."],
          ["Your own reports", "Build custom reports, or connect the data to SAP, Oracle, Microsoft Dynamics or Tally."]
        ]) + '<p class="sf-note">Secondary sales tracking is part of ' + L("/dms", "Sokrio DMS") + ". To find slipping shops and new opportunities in the same data, see " + L("/executive-intelligence", "Executive Intelligence") + ". For the numbers worth following, read " + L("/blogs/distributor-performance-metrics", "eight distributor performance metrics") + ".</p>", true),
    cases: ["sales", "visits", "time", "ta"],
    cta: ["See your secondary sales in one place", "Book a personalised demo in 30 minutes, then try the full platform with your team. No credit card required."],
    faqTitle: "Secondary sales: common questions",
    faqs: [
      { q: "What are secondary sales?", a: "Secondary sales are the sales from a distributor to retail shops. Primary sales are the sales from the company to the distributor." },
      { q: "Why is my ERP not enough to track secondary sales?", a: "An ERP usually records what you invoice to distributors, which is primary sales. What distributors sell to shops happens outside it. A distribution management system records those orders and can send them to your ERP." },
      { q: "Can it work together with our ERP?", a: "Yes. Sokrio works alongside the systems you already run. We build API connections to SAP, Oracle, Microsoft Dynamics, Tally and local custom databases." },
      { q: "Does it work where the mobile network is weak?", a: "Yes. Orders can be taken offline. They sync when the phone is back online." },
      { q: "How long does it take to start?", a: "Onboarding typically takes 2 to 4 weeks, depending on your scale, integrations and any custom route logic." }
    ]
  },

  "/field-force-tracking": {
    name: "Field Force Tracking",
    title: "Field Force Tracking & Attendance App Bangladesh | Sokrio",
    description: "See where your sales team is, which shops they visited and what they sold. GPS tracking, field attendance and route plans in one app that works offline.",
    eyebrow: "Field force tracking", h1: "Know which shops your team visited, not just where they were",
    lead: "Sokrio brings GPS tracking, field attendance, shop check-ins and orders into one app. Your team starts the day in the market, and supervisors see the work as it happens.",
    body: (k) =>
      k.sec(k.head("What Sokrio records", "Location on its own says little. Sokrio connects it to visits and sales.") +
        k.cards([
          ["Live location", "See where each sales representative is now, on one map."],
          ["Field attendance", "Day in and day out are recorded with time and location. Nobody travels to the office to sign a register."],
          ["Verified shop visits", "Check-in works by GPS and distance, so a visit counts only at the shop."],
          ["Planned against actual", "Compare the route plan with the shops that were really visited, and see which ones were skipped."],
          ["Orders from each visit", "Every order is linked to the shop, the route and the person who took it."],
          ["Targets and performance", "Follow visits, orders and targets by person, route and territory."],
          ["Travel allowance", "Calculate allowance from the real route instead of handwritten slips."],
          ["Leave", "Leave requests are sent and approved in the same app."]
        ])) +
      k.sec(k.head("Register, WhatsApp group or tracking app?", "Many teams in Bangladesh still use the first two. This is what each one can show you.") +
        k.table(["", "Paper register", "WhatsApp group", "Sokrio"], [
          ["Attendance", "Signed at the office, so the day starts late", "A photo or a message, checked by hand", "Recorded in the field with time and location"],
          ["Proof of a visit", "None", "A photo, if someone sends it", "GPS check-in at the shop"],
          ["Orders", "Written again at the office", "Typed again from messages", "Taken once, sent straight to the distributor"],
          ["Travel bills", "Based on handwritten slips", "Based on what people report", "Based on the real route"],
          ["End of the month", "Days of collecting papers", "Scrolling back through chats", "Reports are ready"]
        ]), true) +
      k.sec(k.head("How to introduce tracking to your team", "Tracking works best when the team sees what is in it for them.") +
        k.steps([
          ["Explain what is recorded", "Tell the team what the app records, when, and who can see it."],
          ["Start with the benefits", "No morning trip to the office, no paper reports in the evening, faster travel bills."],
          ["Begin with one territory", "Fix the route plans and shop locations there first, then add the others."],
          ["Coach with the data", "Use the numbers to help people, not only to find mistakes."],
          ["Review the routes", "After a few weeks, move shops between routes where the days are too long or too short."]
        ]) + '<p class="sf-note">Field force tracking is part of ' + L("/sales-force-automation", "Sokrio sales force automation") + ". See the full " + L("/features", "feature list") + ", or how it helps " + L("/use-cases", "managers, supervisors and sales representatives") + ".</p>"),
    cases: ["work", "ta", "visits", "time"],
    cta: ["See your own routes on the map", "Book a personalised demo in 30 minutes, then try the full platform with your team. No credit card required."],
    faqTitle: "Field force tracking: common questions",
    faqs: [
      { q: "What is field force tracking?", a: "Field force tracking shows where a field team is working and what it gets done: attendance, shop visits, routes and orders. Companies use it for sales representatives, delivery staff and their supervisors." },
      { q: "Can it work without internet?", a: "Yes. Sales representatives can check in and take orders without a connection. The data syncs when the network returns." },
      { q: "How do you know a visit really happened?", a: "The app compares the phone's GPS position with the shop's saved location when the sales representative checks in." },
      { q: "Can it reduce travel allowance bills?", a: "Yes, when allowance is calculated from the real route. One Sokrio customer, a lubricant importer, reported 75% lower travel allowance bills." },
      { q: "Is the app available in Bangla?", a: "Yes. Sokrio works in English and Bangla." }
    ]
  },

  "/industries": {
    name: "Industries",
    title: "Distribution Software for FMCG, Pharma, Cement | Sokrio",
    description: "Sokrio serves manufacturers and distributors in 22 industries: FMCG, dairy, edible oil, pharma, agro, cement, electricals and lubricants in Bangladesh.",
    eyebrow: "Industries", h1: "One platform for every business that sells through distributors",
    lead: "52 companies in 22 industries run their distribution on Sokrio. The products are different, but the work is the same: reach the shop, take the order, deliver, collect.",
    body: (k) =>
      k.sec(k.head("What matters in your industry", "Every business sells in its own way. Here is where Sokrio helps in each one.") +
        k.cards([
          ["FMCG and packaged food", "Many products, thousands of small shops and frequent offers. Route plans, shelf orders and trade promotions keep the field team consistent."],
          ["Dairy and fresh food", "Short shelf life leaves no room for slow orders. Shop orders reach the distributor straight away, and returns are recorded. " + L("/results/sales-increase", "Dairy case study")],
          ["Edible oil, rice and grains", "Wide coverage from city markets to rural bazaars. Planned visits and check-ins show which shops were missed. " + L("/results/market-visit-efficiency", "Edible oil case study")],
          ["Pharma", "Field teams visit pharmacies on fixed routes. Visits, orders, stock and collections stay in one record for each pharmacy."],
          ["Agro and seeds", "Demand follows the season and customers are far apart. Offline orders and distributor stock help you prepare before the peak."],
          ["Cement and building materials", "Fewer dealers, larger orders and longer credit. Orders, deliveries and collections are followed dealer by dealer."],
          ["Electricals and hardware", "Long product lists sold through dealers and shops. The product list, prices and offers are on the phone, so orders are right the first time."],
          ["Lubricants and industrial supplies", "Long distances and costly travel. Real routes keep travel allowance under control. " + L("/results/ta-bill-reduction", "Lubricant case study")]
        ])) +
      k.sec(k.head("Same platform, your own rules", "Sokrio adapts to the way your company already sells.") +
        k.cards([
          ["Your channels", "Grocery, wholesale, modern trade, pharmacy or dealer networks, each with its own view."],
          ["Your prices and taxes", "Local tax and discount structures, set up for your business."],
          ["Your workflow", "Custom approval steps, route behaviour and report templates."],
          ["Your systems", "API connections to SAP, Oracle, Microsoft Dynamics, Tally and local databases."]
        ]) + '<p class="sf-note">See ' + L("/dms", "Sokrio DMS") + " for the distributor side, " + L("/sales-force-automation", "sales force automation") + " for the field team, " + L("/secondary-sales-tracking", "secondary sales tracking") + " for the numbers, and " + L("/pricing", "the packages") + " to compare. " + L("/sokrio-radar", "Sokrio Radar") + " adds what people say about your brand online.</p>", true),
    cases: ["sales", "visits", "ta", "work"],
    cta: ["Tell us how your company sells", "We will show you Sokrio with your own kind of products, routes and distributors in a 30-minute demo."],
    faqTitle: "Industries: common questions",
    faqs: [
      { q: "Is Sokrio only for FMCG companies?", a: "No. FMCG is where many customers come from, but Sokrio is used in 22 industries, including food, agro, pharma, cement and electricals." },
      { q: "We sell through dealers, not distributors. Does it fit?", a: "Yes. A dealer network works the same way in Sokrio: dealers have their own stock, orders, deliveries and collections, and your field team visits them on planned routes." },
      { q: "Can it follow our own business rules?", a: "Yes. Sokrio DMS supports custom workflows, local tax and discount structures, specialised route behaviour and custom report templates." },
      { q: "Is there a minimum company size?", a: "Tell us how many people work in the field and we will suggest a package. The price scales with the number of field users." }
    ]
  }
};

function html(tpl, pageJs, path, css, arrow) {
  const P = PAGES[path], a = tpl.indexOf("<main>"), b = tpl.lastIndexOf("</main>");
  if (!P || a < 0 || b < a) return null;
  const k = {
    head: (h, p) => '<div class="section-head"><h2 class="h-l">' + h + "</h2>" + (p ? '<p class="lead">' + p + "</p>" : "") + "</div>",
    sec: (inner, alt) => '<section class="section"' + (alt ? ' style="background:var(--bg-2)"' : "") + '><div class="wrap">' + inner + "</div></section>\n",
    cards: (l) => '<div class="sf-grid">' + l.map(([t, d]) => '<div class="sf-c"><h3>' + t + "</h3><p>" + d + "</p></div>").join("") + "</div>",
    steps: (l) => '<ol class="sf-day">' + l.map(([t, d]) => "<li><b>" + t + "</b><span>" + d + "</span></li>").join("") + "</ol>",
    table: (h, rows) => '<div class="sf-tw"><table class="sf-t sf-wide"><thead><tr>' + h.map((c) => (c ? '<th scope="col">' + c + "</th>" : "<th></th>")).join("") + "</tr></thead><tbody>" +
      rows.map((r) => '<tr><th scope="row">' + r[0] + "</th>" + r.slice(1).map((c, i) => '<td data-k="' + h[i + 1] + '">' + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>"
  };
  // the grey and white bands go on after the last section of the page's own text
  const own = P.body(k), greyLast = own.lastIndexOf('<section class="section" style=') > own.lastIndexOf('<section class="section">');
  const body = "<main>\n" + css +
    '<section class="sf-hero"><div class="wrap"><div class="section-head"><span class="eyebrow">' + P.eyebrow + "</span><h1>" + P.h1 + '</h1><p class="lead">' + P.lead + "</p>" +
    '<div class="hero-ctas"><a class="btn btn-primary" href="/contact">Start free trial ' + arrow + '</a><a class="btn btn-ghost" href="/contact">Talk to sales</a></div></div></div></section>\n' + own +
    k.sec(k.head("What Sokrio customers reported", "") + '<div class="sf-grid">' + P.cases.map((c) => CASES[c]).map(([n, t, w, u]) => '<a class="sf-c sf-r" href="' + u + '"><b>' + n + "</b><p>" + t + "</p><small>" + w + "</small></a>").join("") + "</div>" +
      '<p class="sf-note">' + L("/results", "All case studies") + "</p>", !greyLast) +
    '<section class="section"' + (greyLast ? ' style="background:var(--bg-2)"' : "") + '><div class="wrap"><div class="section-head center" style="margin-bottom:0"><h2 class="h-l">' + P.cta[0] + '</h2><p class="lead">' + P.cta[1] + "</p>" +
    '<div class="hero-ctas" style="justify-content:center"><a class="btn btn-primary" href="/contact">Start free trial ' + arrow + '</a><a class="btn btn-ghost" href="/pricing">See the packages</a></div></div></div></section>\n';
  const tail = tpl.slice(b).replace(/<script>[\s\S]*?<\/script>\n?/g, "");
  return tpl.slice(0, a) + body + tail.replace(/<\/body>/, () => pageJs + "\n</body>");
}

module.exports = { PAGES, html };
