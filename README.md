# sokrio.com — পোর্টেবল কপি

কপি করা হয়েছে: ৩ ডিসেম্বর ২০২৬, live sokrio.com থেকে।
এই কপি যেকোনো ডোমেইন ও হোস্টিং-এ আপলোড করে লাইভ করা যায়। এর জন্য কোনো সার্ভার কোড, ডাটাবেস বা Node.js লাগে না।

## ভেতরে কী আছে

| ফোল্ডার / ফাইল | কী |
|---|---|
| `site/` | পুরো ওয়েবসাইট। হোস্টিং-এ এই ফোল্ডারের **ভেতরের সবকিছু** আপলোড করবেন। |
| `sokrio-site-upload.zip` | `site/`-এর সবকিছু এক zip-এ, cPanel-এ সরাসরি আপলোড করার জন্য। |
| `Open Sokrio Copy.bat` | ডাবল-ক্লিক করলে নিজের কম্পিউটারে http://localhost:8080 -এ সাইটটা খুলবে। |
| `tools/` | কপি আবার তাজা করা, ডোমেইন বদলানো আর zip বানানোর স্ক্রিপ্ট। |
| `mirror-log.json` | কোন কোন পেজ, ফাইল আর ডেটা কপি হয়েছে তার তালিকা। |

**নতুন ডিজাইন:** Home পেজ নতুন ডিজাইনের। নতুন ৩টা পেজও আছে: `/dms`, `/executive-intelligence`, `/sokrio-radar`। বিস্তারিত নিচে "নতুন ডিজাইন" অংশে।

**পাবলিক সাইট:** ৩২টা পেজ। Home, Features, Use Cases, Pricing, Results আর তার ৫টা কেস স্টাডি, Blogs আর ৯টা পোস্ট, Careers আর ৪টা চাকরি, Contact, Privacy, Terms, Refund, আর 404 পেজ।
সাথে সব ছবি, ফন্ট আর স্ক্রিপ্ট, আর সাইট যেসব ডেটা API থেকে আনে (লোগো, testimonial, award, FAQ, pricing, blog, job, case study)।

**Admin (`/admin`):** ১৪টা স্ক্রিনের ফ্রন্টএন্ড: login, dashboard, blog, blog editor, content, inquiries, jobs, media, newsletter, notices, SEO আর ৩টা settings পেজ।

## নতুন ডিজাইন (৩ ডিসেম্বর ২০২৬)

| পেজ | ঠিকানা | কোথা থেকে |
|---|---|---|
| Homepage (নতুন) | `/` | `Sokrio - Homepage Redesign.html` |
| Sokrio DMS (নতুন পেজ) | `/dms` | `Sokrio - DMS.html` |
| Executive Intelligence (নতুন পেজ) | `/executive-intelligence` | `Sokrio---Executive-Intelligence-Radar-Pages/index.html` |
| Sokrio Radar (নতুন পেজ) | `/sokrio-radar` | একই ফাইল |

- **বাকি পেজ:** Features, Use Cases, Pricing, Results, Blogs, Careers, Contact, policy, 404 আর admin আগের ডিজাইনেই আছে।
- **Other Services মেনু:** পুরোনো পেজগুলোর হেডারে Pricing-এর পরে "Other Services" মেনু যোগ হয়েছে, মোবাইল মেনুতেও। এতে Sokrio DMS, Executive Intelligence আর Sokrio Radar আছে। মেনুর লেখা বদলাতে `site/assets/other-services.js`-এর `ITEMS` দেখুন।
- **মোবাইল:** সব পেজ ৩২০, ৩৬০, ৩৭৫, ৪১৪ আর ৭৬৮px চওড়া স্ক্রিনে পরীক্ষা করা হয়েছে (৩ ডিসেম্বর)। কিছু পাশে বেরিয়ে যায় না, কোনো লেখা অন্য কিছুর ওপর পড়ে না। নতুন ডিজাইনের ঠিক করাগুলো ডিজাইন ফাইলেই করা, তাই আবার বানালেও থাকবে। পুরোনো পেজের মোবাইল মেনুর পেছনের রং এখন পুরো গাঢ়, যাতে পেজের লেখা ভেতর দিয়ে দেখা না যায় (`other-services.js`)।
- **পেজ থেকে পেজে:** পুরোনো পেজের লোগোতে ক্লিক করলে নতুন homepage খোলে, আর নতুন পেজের মেনু থেকে পুরোনো পেজগুলোতে যাওয়া যায়।
- **Light/dark:** একবার বেছে নিলে নতুন-পুরোনো সব পেজে সেটাই থাকে।
- **ছবি:** নতুন ডিজাইনের ছবিগুলো আলাদা ফাইল হিসেবে আছে, `site/assets/new/`-এ।
- **পুরোনো homepage:** মুছে ফেলা হয়নি, `tools/backup/`-এ রাখা আছে। এটা সাইটে দেখা যায় না।
- **sitemap.xml:** নতুন ৩টা পেজ যোগ করা হয়েছে। নতুন পেজগুলোর canonical লিংকও `set_domain.py` দিয়ে নতুন ডোমেইনে বদলায়।

**Admin-এর সাথে সম্পর্ক:**
- নতুন homepage-এর ৪টা অংশ admin-এর **Content** থেকে আসে: **Logos, Testimonials, Awards, FAQs**। ডেটা থাকে `site/api/v1/content/*.json`-এ। পুরোনো পেজগুলোও এই ডেটাই পড়ে।
  - `newdesign.py` চালালে এই ডেটা দিয়ে homepage বানানো হয়। তাই পেজে আলাদা কিছু লোড করতে হয় না, আর backend ছাড়াও চলে।
  - সাজানোর ক্রম admin-এর `order` অনুযায়ী। FAQ-এর মধ্যে শুধু Active গুলো দেখায়, আর প্রথমটা খোলা থাকে।
  - লোগোর সাইজ ছবির মাপ দেখে নিজে থেকে ঠিক হয়, যাতে চওড়া আর লম্বা লোগো একই রকম ভারী দেখায়।
  - **Award-এর Title এভাবে লিখবেন:** `নাম — কী জিতেছে (সাল)`। যেমন `Shark Tank Bangladesh — Deal winner (2024)`। ছবির নাম `-white` দিয়ে শেষ হলে (যেমন `award-bangabandhu-white.webp`) কার্ডের পেছনে সাদা ব্যাকগ্রাউন্ড আসে।
  - কোনো তালিকা খালি থাকলে সেই অংশ ডিজাইনের মতোই থাকে।
  - ৩ ডিসেম্বর এই ৪টা তালিকায় নতুন ডিজাইনের কনটেন্ট বসানো হয়েছে (১৫টা লোগো, ৩টা testimonial, ৫টা award, ৫টা FAQ)। আগের ফাইলগুলো `tools/backup/`-এ রাখা আছে।
  - **খেয়াল রাখবেন:** লাইভ sokrio.com-এর admin-এ এখনো পুরোনো তালিকা আছে। `mirror.py` দিয়ে আবার কপি নিলে পুরোনো তালিকা চলে আসবে। লাইভ admin-এ এই ৪টা তালিকা একবার ঠিক করে নিন।
  - `fixes.py` এখনো লোগো আর testimonial-এর তালিকা নিজে বসায় (লাইভ admin-এর ভুল লোগো ঠিক করতে)। লাইভ admin ঠিক হয়ে গেলে `fixes.py`-এর item 5 আর 8 বাদ দিলেই admin-এর তালিকা সরাসরি ব্যবহার হবে।
- admin-এর বাকি Content (Pricing, Case studies), Blog আর Jobs পুরোনো পেজগুলোতে আগের মতোই কাজ করে। যেমন Pricing, Results, Blogs আর Careers।
- admin-এর SEO অংশ নতুন ৪টা পেজের টাইটেল বা বিবরণ বদলায় না। সেগুলো ডিজাইন ফাইলে আছে।

**নতুন ডিজাইনে কিছু বদলালে:**
1. ডিজাইন ফাইলটা আবার বানান।
2. চালান:
   ```
   cd tools
   python -I newdesign.py
   python -I make_zip.py
   ```

## যাচাই যা করা হয়েছে

- সব পেজ কপি থেকে খুলে দেখা হয়েছে: কোনো ফাইল বাদ নেই, কোনো ছবি ভাঙা নেই, কোনো স্ক্রিপ্ট এরর নেই।
- Home, Blogs, Careers, Results, Pricing আর একটা job পেজের লেখা live sokrio.com-এর সাথে অক্ষরে অক্ষরে মিলিয়ে দেখা হয়েছে, পুরোপুরি এক।
- Contact পেজ আর admin login পাশাপাশি স্ক্রিনশট নিয়ে মেলানো হয়েছে, হুবহু এক।
- লাইভ সাইটে যে জিনিসগুলো নিজেই "not found" দেয় (যেমন পুরনো blog পোস্টের API ডেটা), কপিও ঠিক সেই উত্তরই দেয়।

## হোস্টিং-এ লাইভ করা

### cPanel / shared hosting (Apache)
1. cPanel → File Manager → `public_html` খুলুন।
2. `sokrio-site-upload.zip` আপলোড করে **Extract** করুন।
3. হয়ে গেল। `.htaccess` ফাইলটা আগে থেকেই আছে। এটা `/blogs`-এর মতো URL ঠিক sokrio.com-এর মতো রাখে।
   (File Manager-এ "Show hidden files" চালু করলে `.htaccess` দেখা যাবে।)

### Vercel
`site/` ফোল্ডারে গিয়ে চালান: `npx vercel --prod`। `vercel.json` আগে থেকেই আছে।

### Netlify / Cloudflare Pages
`site/` ফোল্ডারটা drag-and-drop করুন। `_redirects` ফাইলটা আগে থেকেই আছে।

### নিজের VPS (nginx)
`tools/nginx.conf.example` দেখুন।

### অন্য ডোমেইনে বসালে
Google-এর জন্য canonical লিংক, social share ট্যাগ, sitemap আর robots.txt নতুন ডোমেইনে বদলাতে চালান:
```
cd tools
python -I set_domain.py https://www.newdomain.com
python -I make_zip.py
```
আবার sokrio.com-এ ফেরাতে: `python -I set_domain.py https://sokrio.com`

## Admin (Vercel-এ, নিজস্ব backend) — ৩ ডিসেম্বর ২০২৬

Vercel-এ লাইভ সাইটের `/admin` এখন নিজের ছোট backend দিয়ে চলে: `site/api/cms.js` (Vercel function) আর `site/api/_cms/`।
- **সেভ করলে কী হয়:** ডেটা GitHub রেপোতে একটা কমিট হয়ে যায়। Vercel তখন সাইট আবার deploy করে, **প্রায় ১ মিনিটে** লাইভ সাইটে দেখা যায়। admin-এর তালিকায় সাথে সাথেই দেখা যায়।
- **যা কাজ করে:** Website Content (Logos, Testimonials, Awards, FAQs, Pricing, Case studies), Blog Posts, Job Openings, Media Library (ছবি/PDF আপলোড, সর্বোচ্চ ৪ MB), Settings → General (maintenance mode)।
  - Logos/Testimonials/Awards/FAQs বদলালে নতুন homepage-এর ওই অংশও নতুন করে লেখা হয়।
  - নতুন blog post, job বা case study-র নিজের পেজও কাজ করে (পুরোনো একটা পেজের ছাঁচ দিয়ে বানানো আসল HTML ফাইল; অজানা ঠিকানা 404 দেয়)।
  - Blog-এ শুধু **Published** পোস্ট সাইটে আসে। "Scheduled" নিজে থেকে প্রকাশ হয় না, সময় হলে Publish চাপতে হবে।
- **রোল অনুযায়ী লগইন (২৪ ডিসেম্বর ২০২৬):** `site/api/_cms/access.js`। প্রতিটা অনুরোধ সার্ভারে যাচাই হয়, মেনু লুকানো শুধু দেখার সুবিধার জন্য।
  - **Master Admin** (admin@sokrio.com): সব কিছু। পাসওয়ার্ড Vercel-এর `ADMIN_PASSWORD`।
  - **HR** (hr@sokrio.com): Job Openings, Notices। **Marketing** (marketing@sokrio.com): Blog, Media, Website Content, Newsletter, SEO, Analytics। **Sales** (sales@sokrio.com): Inquiries, Newsletter, Website Content।
  - পাসওয়ার্ড দেওয়া/বদলানো, অ্যাকাউন্ট বন্ধ করা, রোলের অনুমতি বদলানো: Master Admin → Settings → Users & Roles ("Reset Pass" নতুন পাসওয়ার্ড দেখায়, একবারই)।
  - প্রত্যেকের নিজের ড্যাশবোর্ড: `site/api/_cms/dashboard.js` (শুধু আসল সংখ্যা)।
- **Analytics পেজ (২৪ ডিসেম্বর ২০২৬):** Google Analytics-এর তথ্য admin-এর ভেতরেই। Backend `site/api/_cms/analytics.js` (Google Analytics Data API, ফ্রি, শুধু পড়ে), স্ক্রিন `site/admin/_next/static/chunks/app/analytics/page-sk4.js` (হাতে লেখা; বদলালে নতুন নাম দিন)। Vercel-এ `GA_SERVICE_ACCOUNT` লাগে: Google Cloud service account-এর পুরো JSON key, যাকে Analytics-এ Viewer করা আছে (ইমেইল লাল দেখালে Google-এর `properties.accessBindings.create` ফর্ম দিয়ে যোগ করতে হয়; ২৪ ডিসেম্বর এভাবেই হয়েছে)। না থাকলে পেজেই ধাপগুলো দেখায়। “Right now” ৩০ সেকেন্ড পরপর, বাকিটা ৫ মিনিট পরপর নতুন হয়। Button-এর ক্লিক (`click_free_trial`, `click_demo`, `click_contact`, `click_phone`, `click_email`, `click_app`) গোনে `_cms/seo-more.js`-এর CLICKS (সব পেজের head-এ; বদলালে `node tools/apply_seo.js`), পাঠানো form (`generate_lead`, `newsletter_signup`, `job_application`) গোনে `portable.js`; শুধু sokrio.com-এ, অন্য ঠিকানা থেকে না। “What people type in Google” অংশটা Search Console থেকে আসে: Google Cloud-এ Search Console API ও Site Verification API চালু করে Analytics পেজে Connect চাপতে হয় (শুধু Master Admin)। Search Console-এর Add user form service account নেয় না (Google-এর bug), তাই CMS home page-এ একটা `google-site-verification` tag বসিয়ে (`global.googleVerificationCms`) নিজেই অনুমতি নেয়; tag-টা মুছবেন না।
- **মাসিক SEO Report (৩১ ডিসেম্বর ২০২৬):** প্রতি মাসের ১ তারিখ সকাল ৮টার দিকে আগের মাসের রিপোর্ট নিজে থেকে মেইলে যায় (sahiuddin@sokrio.com, sifat@sokrio.com; বদলাতে `SEO_MAIL_TO` বা `_cms/mail.js`-এর TO) আর Admin → SEO Report-এ থাকে (Analytics-এর অনুমতি যার আছে সে দেখে)। Vercel-এর cron (`vercel.json`, দিনে ৪ বার, ফ্রি) `/api/cms/v1/cron/seo-report` ডাকে; কাজ না থাকলে কিছু করে না। গুগল উত্তর না দিলে ওই দিনই ১১টা, ২টা, ৫টায়, তারপর ১০ তারিখ পর্যন্ত আবার চেষ্টা করে। ৫ তারিখে সংখ্যা আবার পড়ে চূড়ান্ত করে (দ্বিতীয় মেইল যায় না)। Backend `site/api/_cms/report.js` (সংগ্রহ, যাচাই = `checks()`, সময়সূচি), মেইলের চেহারা `report-mail.js`, স্ক্রিন `site/admin/_next/static/chunks/app/seo-report/page-sr1.js` (হাতে লেখা; বদলালে নতুন নাম দিন)। রিপোর্ট Upstash-এর `seo-reports`-এ থাকে, repo-তে না। `CRON_SECRET` ঐচ্ছিক।
- **ডাটাবেস (Upstash Redis, ফ্রি প্ল্যান):** Vercel → Storage থেকে যুক্ত। এতে থাকে staff লগইন (পাসওয়ার্ডের শুধু hash), Inquiries, Newsletter subscriber আর campaign-এর খসড়া। এগুলো কখনো রেপোতে রাখা হয় না। যুক্ত না থাকলে শুধু Master Admin ঢুকতে পারে, ফর্মের ইমেইল তবু যায়। কোড: `site/api/_cms/db.js`।
- **ইমেইল কোথায় যায়:** Contact ফর্ম → akib@sokrio.com, চাকরির আবেদন (CV সহ) → nawshin@sokrio.com, Newsletter → `MAIL_TO` বা `SMTP_USER`। বদলাতে `CONTACT_MAIL_TO` / `JOBS_MAIL_TO` / `MAIL_TO` (Vercel) বা `site/api/_cms/mail.js`।
- **Notices & Banners:** তালিকা `cms/notices.json`-এ। চালু নোটিশ সব পেজের নিচে ডানে ছোট কার্ডে দেখায় (`site/assets/notices.js`)।
- **যা কাজ করে না:** Newsletter campaign সবাইকে পাঠানো (খসড়া রাখা যায়), Monitoring-এর লগ (Monitoring পেজে সার্ভার আর ডাটাবেসের আসল অবস্থা দেখায়)।
- **ডেটা কোথায় থাকে:** admin-এর পুরো তালিকা `cms/*.json`-এ (প্রকাশ হয় না)। পাবলিক পেজ যা পড়ে, সেটা `site/api/v1/...json`। আপলোড করা ফাইল `site/uploads/`-এ।
- **লগইন:** ইমেইল আর পাসওয়ার্ড রেপোতে নেই। এগুলো থাকে Vercel → Project → Settings → Environment Variables-এ:
  - `ADMIN_EMAIL`, `ADMIN_PASSWORD`: admin লগইন
  - `GITHUB_TOKEN`: GitHub-এর fine-grained token, শুধু এই রেপোতে "Contents: Read and write" অনুমতি সহ
  - পাসওয়ার্ড বদলালে সবাই লগআউট হয়ে যায়। বদলানোর পর Vercel-এ Redeploy চাপতে হবে।
- **খেয়াল রাখবেন:** admin থেকে সেভ করলে রেপোতে নতুন কমিট আসে। কম্পিউটারে কাজ করার আগে `git pull` করে নিন। আর `mirror.py` দিয়ে আবার কপি নিলে admin-এর বদলগুলো চাপা পড়তে পারে। `fixes.py` আর admin-এর লোগো/testimonial তালিকা বদলায় না, যদি `cms/` ফোল্ডারে সেগুলো থাকে।
- **Blog-এ ছবি আর টেবিল:** editor-এর **Image** আর **Table** বাটন (`site/assets/admin-editor.js`, portable.js লোড করে)। এগুলো লেখার মাঝে কোড বসায়, যেমন `[image src="/uploads/x.webp" width="50%" align="right" caption="..."]` আর `[table]`, `| a | b |`, `[/table]`। সেভ করার সময় backend (`site/api/_cms/rich.js`) কোডগুলোকে আসল ছবি আর টেবিল বানায়, কিন্তু admin-এ কোডই থাকে। ছবি বদলাতে চাইলে কার্সর ছবির লাইনে রেখে Image চাপুন। বাঁয়ে বা ডানে রাখা ছবি মোবাইলে পুরো চওড়া দেখায়।
- **Vercel-এর নিয়ম:** `api` ফোল্ডারে function থাকলে Vercel সেই ফোল্ডারের অন্য ফাইল দেখায় না। তাই deploy-এর সময় `site/vercel.json`-এর buildCommand `api/v1` কপি করে `apidata/v1`-এ রাখে, আর rewrite `/api/v1/*` পাঠায় সেখানে। ফাইল সবসময় `site/api/v1`-এই বদলাবেন।
- **কমিটের লেখক:** Vercel (ফ্রি প্ল্যান) শুধু sifatoni-র কমিট deploy করে। এই রেপোর git লেখক তাই sifatoni (noreply ইমেইল)।
- **SEO (Admin → SEO Settings):** `site/api/_cms/seo.js`, সেটিং থাকে `cms/seo.json`-এ।
  - **Global SEO:** ডিফল্ট টাইটেল, বিবরণ, keywords, শেয়ার ছবি (`/images/og/sokrio-share.png`, `tools/make_share_images.py` দিয়ে বানানো) আর X handle (খালি রাখলে বসে না)। যে পেজে নিজের মান নেই, সেখানে এগুলো বসে।
  - **Page-by-Page:** ১৪টা মূল পেজের টাইটেল, বিবরণ, keywords, শেয়ার ছবি আর noindex। ঘর খালি রাখলে পেজের আগের মান থাকে।
  - **Sitemap Manager / Robots.txt:** `site/sitemap.xml` আর `site/robots.txt` নতুন করে লেখা হয়। Blog post, case study আর খোলা চাকরি sitemap-এ নিজে থেকে যোগ হয়।
  - প্রতিটা পেজে canonical, Open Graph/Twitter ট্যাগ আর structured data (JSON-LD: Organization, WebSite, SoftwareApplication, BlogPosting, JobPosting, Article, Breadcrumb) বসে।
  - Blog post, job বা case study সেভ করলে সেটার পেজের ট্যাগ (নিজের টাইটেল, বিবরণ, ছবি) আর sitemap নিজে থেকে বদলায়। নতুন হলে পুরোনো একটা পেজের কপি দিয়ে তার নিজের পেজ তৈরি হয় (`<meta name="sokrio-page" content="generated">` চিহ্নসহ)। মুছলে সেই কপিও মুছে যায়।
  - পুরোনো (Next.js) পেজে `<head>`-এর মান পেজের ভেতরের স্ক্রিপ্টেও থাকে। দুটো একসাথে বদলানো হয়, তাই পেজে কোনো error আসে না।
  - Python টুল দিয়ে পেজ আবার বানালে শেষে `node tools/apply_seo.js` চালান। না হলে SEO ট্যাগ হারিয়ে যাবে।
- **লেখা সরাসরি HTML-এ (২৪ ডিসেম্বর ২০২৬):** `site/api/_cms/prerender.js` ব্লগ, চাকরি, case study আর তালিকার পেজের লেখা HTML ফাইলের ভেতরে বসায়, যাতে সার্চ ইঞ্জিন JavaScript ছাড়াই পড়তে পারে। admin থেকে সেভ করলে নিজে থেকেই হয়।
- **দ্রুত প্রথম লোড:** `site/api/_cms/pages.js` নতুন ডিজাইনের পেজে `<style id="sk-first">` বসায় (হিরোর লেখা সাথে সাথে দেখায়, আর ফোনের কিছু নিয়ম)। ছবির ছোট কপিগুলোর নাম `-s.webp`।
- **Sales Force Automation পেজ:** `site/sales-force-automation/index.html`, হাতে বানানো।
- **Secondary Sales Tracking, Field Force Tracking, Industries পেজ:** লেখা আছে `site/api/_cms/landing.js`-এ। বদলানোর পর `node tools/apply_seo.js` চালাতে হয়। পেজের শেষের প্রশ্ন-উত্তর, title ও description বদলানো যায় Admin → SEO থেকে।
- **`site/_next`-এর কোনো ফাইলের নাম বদলালে** `python tools/check_chunks.py` চালান; কোনো পেজ না-থাকা ফাইল চাইলে সেটা দেখায়।
- **ফোনের নিয়ম:** পুরোনো পেজের CSS `site/_next/static/css/88ab5a6bb8e694f8-m172.css`-এর শেষে।
- **admin-এর লাইট/ডার্ক আর ফোন লেআউট:** রং আর ফোনের নিয়ম `site/admin/_next/static/css/06c5f5fbb1771fac-t1.css`-এর শেষে। পছন্দ থাকে ওই ব্রাউজারে (`sokrio_cms_theme`), ডিফল্ট ডার্ক; `portable.js` পেজ আঁকার আগেই বসায়। ফোনে টেবিলের প্রতিটা সারি একটা কার্ড হয়।
- **ক্যাশ:** `_next/static`, `assets/new` আর `uploads` ব্রাউজারে ১ বছর থাকে। ওখানকার ফাইল বদলালে নতুন নাম দিন আর সব জায়গায় নামটা বদলান।
- **SEO-র বাড়তি ৪টা ট্যাব (৬ ডিসেম্বর ২০২৬):** Admin → SEO-তে Robots.txt-এর পরে। স্ক্রিন `site/assets/admin-seo-extra.js` (portable.js লোড করে), backend `site/api/_cms/seo-more.js`, API `GET/PUT /api/v1/seo/extra`। সেটিং থাকে `cms/seo.json`-এ।
  - **Analytics:** Google Analytics 4-এর ID (G-…), Google Search Console আর Bing-এর verification কোড। Analytics সব পেজে বসে, verification কোড শুধু Home-এ। Contact form পাঠানো হলে Analytics-এ `generate_lead`, ভিডিও চালু করলে `video_start` ইভেন্ট যায়।
  - **Redirects:** পুরোনো ঠিকানা থেকে নতুন ঠিকানায় 301। সেভ করলে একসাথে লেখা হয় `site/vercel.json`, `site/_redirects` (Cloudflare/Netlify), `site/.htaccess` (cPanel) আর `tools/redirects.txt`-এ। লাইভ পেজ redirect করা যায় না, আর redirect-এর শিকল (A→B→C) নিজে থেকে A→C হয়ে যায়। শুরুতে পুরোনো ১৬টা blog post-এর redirect বসানো আছে। Article 2, 3, 5 প্রকাশ হলে সেগুলোর redirect `/blogs` থেকে নতুন পোস্টে বদলে দিন (Note ঘরে লেখা আছে কোনটা)।
  - **FAQs & Videos:** যেকোনো পেজে প্রশ্ন-উত্তর আর YouTube ভিডিও। নতুন ডিজাইনের পেজে HTML-এর ভেতরেই বসে (`<!--seo-extras-->`), পুরোনো পেজে ফুটারের ওপরে ব্রাউজারে বসে (`site/seo-extras.json` + `site/assets/seo-extras.js`)। Google পায় FAQPage আর VideoObject structured data হিসেবে। Home আর DMS পেজে আগে থেকে থাকা FAQ-ও নিজে থেকে Google-এর ডেটায় যায়।
  - **Glossary:** `/glossary` পেজ, শব্দের তালিকা থেকে বানানো (DMS পেজের হেডার, ফুটার আর স্টাইল দিয়ে)। প্রতিটা শব্দের নিজের লিংক আছে, যেমন `/glossary#term-strike-rate`। শুরুতে ৩১টা শব্দ আছে। Google পায় DefinedTermSet হিসেবে।
- **Contact form → ইমেইল:** Contact পেজের ফর্ম `site/api/cms.js` (`contactForm`) হয়ে ইমেইলে যায়, Zoho Mail-এর SMTP দিয়ে (`site/api/_cms/mail.js`, কোনো আলাদা প্যাকেজ লাগে না)। কিছুই রেপোতে বা অন্য কোথাও জমা থাকে না। ইমেইলের Reply-To হয় যিনি ফর্ম পাঠিয়েছেন তিনি, তাই Reply করলেই তাঁর কাছে উত্তর যায়। Vercel-এ যোগ করতে হয়:
  - `SMTP_USER`: যে মেইলবক্স থেকে পাঠাবে, যেমন info@sokrio.com
  - `SMTP_PASS`: সেই মেইলবক্সের পাসওয়ার্ড। Zoho-তে two-factor চালু থাকলে Zoho Account → Security → App Passwords থেকে বানানো পাসওয়ার্ড।
  - `MAIL_TO` (ঐচ্ছিক): কে কে পাবে, কমা দিয়ে আলাদা। না দিলে `SMTP_USER`-এ যায়।
  - `SMTP_HOST` আর `SMTP_PORT` (ঐচ্ছিক): ডিফল্ট `smtp.zoho.com` আর `465`।
  - এগুলো না থাকলে বা ইমেইল না গেলে ফর্মে লেখা আসে "Sorry, your message could not be sent. Please email info@sokrio.com or call +880 1896-270280."
  - একই জায়গা থেকে ১০ মিনিটে ৫টার বেশি বার্তা নেয় না। বার্তায় ৩টার বেশি লিংক থাকলে চুপচাপ বাদ দেয় (স্প্যাম)।
- **ক্যাশ (গতি):** `vercel.json`-এ `/assets/new` আর `/uploads` এক বছর ক্যাশ হয় (নাম বদলায় বলে নিরাপদ)। `/images` এক দিন। একই নামে ছবি বদলালে সর্বোচ্চ এক দিন পুরোনোটা দেখা যেতে পারে।
- **কম্পিউটারে পরীক্ষা:** `tools/cms_dev_server.js` (ফাইলের শুরুতে নিয়ম লেখা আছে)।
- অন্য হোস্টে (Vercel ছাড়া) এই backend চলে না। সেখানে `site/portable.js`-এ `cmsApi: ""` দিন।

## যা কপি করা সম্ভব না (গুরুত্বপূর্ণ)

সাইটের **দেখার অংশ** পুরোটা কপি হয়েছে। কিন্তু Sokrio-র **ব্যাকএন্ড সার্ভার আর ডাটাবেস** বাইরে থেকে কপি করা যায় না, login করলেও না। এগুলো sokrio.com-এর সার্ভারের ভেতরে চলে।

তাই এই কপিতে:
- **Contact form আর newsletter:** বার্তা পাঠায় না। বদলে লেখা দেখায় "This form is not connected yet. Please email info@sokrio.com or call +880 1896-270280."
- **Admin:** Vercel ছাড়া অন্য হোস্টে login হবে না (Vercel-এ চলে, উপরের "Admin" অংশ দেখুন)।
- **Blog, job, logo ইত্যাদি:** ৩ ডিসেম্বরের অবস্থায় আটকে থাকবে। admin থেকে নতুন কিছু যোগ করলে কপিতে আসবে না।

**সমাধান: ব্যাকএন্ড চালু হলে এক লাইন বদলালেই সব চলবে।**
1. ডেভেলপারের কাছ থেকে ব্যাকএন্ডের সোর্স কোড আর ডাটাবেস export নিন। ব্যাকএন্ড একটা Node.js API, যার উত্তরের ধরন Fastify-র মতো।
2. সেটা নতুন সার্ভারে চালান। সেই সার্ভারকে নতুন ডোমেইন থেকে আসা request গ্রহণ করতে বলুন (CORS)।
3. `site/portable.js` খুলে উপরের `apiOrigin: ""`-এ ব্যাকএন্ডের ঠিকানা দিন, যেমন `apiOrigin: "https://api.newdomain.com"`।

তাহলে contact form, newsletter আর admin login আবার কাজ করবে।

> **নোট:** live sokrio.com-এর API এখন অন্য ডোমেইন থেকে আসা request ফিরিয়ে দেয় ("Not allowed by CORS")। তাই শুধু `apiOrigin: "https://sokrio.com"` দিলে চলবে না, যতক্ষণ না সার্ভারে নতুন ডোমেইনটা অনুমতির তালিকায় যোগ করা হয়।

## website.docx-এর সংশোধন (৩ ডিসেম্বর ২০২৬)

এই কপিতে `tools/fixes.py` দিয়ে নিচের সংশোধনগুলো করা আছে। live sokrio.com-এ এগুলো এখনো আগের মতোই আছে।

1. **Pricing:** তিনটা প্যাকেজেরই ট্যাগলাইন নতুন।
2. **Footer:** সব পেজে Facebook, LinkedIn আর YouTube-এর আসল লিংক।
3. **Features পেজের carousel:** প্রতি ৪.৫ সেকেন্ডে নিয়মিত বদলায়, মাউস রাখলেও থামে না। ডটে ক্লিক করলে সময় আবার শুরু থেকে গোনে।
4. **Trusted by Leading Brands:** ব্যানার ছবি, Ispahani আর দ্বিতীয় Romania সরানো হয়েছে। বাকি লোগোগুলোর নাম ঠিক করা হয়েছে।
5. **SFA:** Promotion Management আর Order Capture-এর জায়গায় TA/DA Allowance Management আর Field Force Tracking, নতুন আইকনসহ।
6. **App download:** স্ক্যান করা যায় এমন আসল QR কোড আর ক্লিক করা যায় এমন Google Play বাটন। Sokrio App (SR আর Manager) এক লিংকে, Retail App (Smart Retailer) আলাদা লিংকে।
7. **Testimonial:** নকলগুলোর বদলে ৩টা আসল testimonial, ছবিসহ (BEOL, Fair Foods & Lifestyle, Winpower)।
8. **Contact পেজ:** অফিসের Google Map যোগ হয়েছে।

**Blog:** শুধু CMS-এর পোস্ট দেখায়, প্রতিটা লিংকে সঠিক আর্টিকেল খোলে, না থাকা পোস্টে 404 আসে। পুরোনো দুটো লিংক redirect হয় (`tools/redirects.txt`)।

## পুরো সাইটের বাগ ফিক্স (৩ ডিসেম্বর ২০২৬)

এগুলোও `tools/fixes.py`-এর অংশ ১১-তে আছে। live sokrio.com-এ এখনো আগের মতোই আছে।

1. **Privacy Policy:** আগে WordPress-এর নমুনা লেখা ("Suggested text: ...") দেখাত। আসল "SOKRIO Data Privacy Policy" ভুল করে Refund Policy পেজের নিচে ছিল। এখন সেটা Privacy Policy পেজে আছে, Refund পেজে শুধু refund-এর অংশ।
2. **পেজের টাইটেল:** ৮টা পেজের টাইটেলে "| Sokrio | Sokrio" দুবার ছিল, Features-এও। ঠিক করা হয়েছে।
3. **চাকরির পেজ:** ৪টারই টাইটেল ছিল "Join Our Team"। এখন প্রতিটায় নিজের পদের নাম আর বিবরণ (যেমন "DevOps Engineer | Sokrio Careers")।
4. **Pricing:** পেজে কোনো H1 ছিল না। মূল হেডিংটা এখন H1, দেখতে আগের মতোই।
5. **Homepage-এর সংখ্যা:** Mapped Outlets 1M+ → 2M+, Annual Invoices 14M+ → 17M+ (Sokrio deck, সেপ্টেম্বর ২০২৬)।
6. **App download ট্যাব:** "SR App" আর "Manager App" দেখে মনে হতো দুটো আলাদা অ্যাপ। এখন ট্যাবগুলো "Sales Reps", "Managers", "Retailers" আর শিরোনাম "Download Sokrio App for Sales Reps" ইত্যাদি।
7. **লেখার ভুল:** "team Performance culture", Use Cases-এর ভাঙা বাক্য, "30% Increases of Shop Visit Time", Pricing-এর ছোট হাতের feature নাম, "strong grab on MS Word", "Full Subsidize", "revert back"।
8. **Blog-এর লিংক:** আর্টিকেলের ভেতরের `https://sokrio.com/contact` লিংক এখন এই সাইটেরই `/contact`-এ যায়।

**ইচ্ছা করে আগের মতো রাখা হয়েছে (Sokrio-র সিদ্ধান্ত, ৩ ডিসেম্বর ২০২৬):** "$35M+ Annual Value" আর "Up to 76% decrease in TA bill"।

## কপি আবার তাজা করা

live সাইটে কিছু বদলালে চালান:
```
cd tools
python -I mirror.py
python -I pass2.py
python -I fill_missing.py
python -I fixes.py
python -I newdesign.py
python -I make_redirects.py
node apply_seo.js
python -I make_zip.py
```
শুধু Python 3 লাগে, আলাদা কিছু ইনস্টল করতে হয় না।

## প্রযুক্তিগত নোট (ডেভেলপারের জন্য)

- **মূল সাইট:** Next.js App Router, nginx-এর পেছনে চলে। `/admin` আলাদা একটা Next.js অ্যাপ (basePath `/admin`)।
- **`portable.js`:** প্রতিটা পেজের `<head>`-এর শুরুতে যোগ করা। এটা `window.fetch`-কে মোড়ায়:
  - `/api/v1/...` GET → `site/api/v1/...json` থেকে আসে। query থাকলে ফাইলের নামে `@key=value` বসে।
  - live-এ যেগুলো 404 দেয় → `*.404.json` থেকে একই উত্তর, একই 404 status সহ।
  - Next.js RSC নেভিগেশন → `<page>/__rsc.txt` থেকে আসে।
  - `/_next/image?url=…` → মূল ছবির ফাইলে বদলায়।
- **কী বদলানো হয়নি:** মূল HTML আর JS ফাইলে কিছু বদলানো হয়নি। শুধু HTML-এ `portable.js` লাইনটা যোগ হয়েছে, আর `/_next/image` লিংকগুলো মূল ছবিতে বদলানো হয়েছে।
