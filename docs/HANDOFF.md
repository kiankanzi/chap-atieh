# Chap Atieh — brief for the designer / frontend developer

This repository holds a finished, working website for **چاپ آتیه | چاپ افست و تبلیغات**, an offset printing house in Tehran. You are being asked to redesign its look and feel. The server side is done and stays as it is; your work is everything the visitor sees.

Read this page first. The second document, [API.md](API.md), lists every server call and is the reference while you build.

**Contents**

1. [What exists today](#1-what-exists-today)
2. [See it running](#2-see-it-running)
3. [How the project is built](#3-how-the-project-is-built)
4. [What must not change](#4-what-must-not-change)
5. [Run it on your computer](#5-run-it-on-your-computer)
6. [Where things are](#6-where-things-are)
7. [Screens and features](#7-screens-and-features)
8. [States every screen needs](#8-states-every-screen-needs)
9. [Business rules that are fixed](#9-business-rules-that-are-fixed)
10. [Language and formats](#10-language-and-formats)
11. [Brand](#11-brand)
12. [Technical rules](#12-technical-rules)
13. [Addresses and search engines](#13-addresses-and-search-engines)
14. [What to hand back](#14-what-to-hand-back)
15. [Checklist before you hand back](#15-checklist-before-you-hand-back)
16. [If you need something from the server](#16-if-you-need-something-from-the-server)

---

## 1. What exists today

A Persian-only, right-to-left website with four parts:

| Part | Who uses it | What it does |
|---|---|---|
| Public site | Everyone | Home, products with filters, a page and request form for each product, sample work, articles, FAQ, about, contact |
| Login | Everyone | Mobile number and a code sent by SMS. No passwords. |
| Customer panel | Signed-in customers | Their requests and each request's history, quotes, notices, files, account details |
| Staff panel | Staff, by role | Handle requests, edit products and their forms, filters, articles, samples, site texts, users and roles |

It is not a shop. There is no basket and no online payment. A customer fills in a product's form and sends a **request**; staff answer with a quote and move the request through fixed stages.

**Technology.**
- **Frontend:** Next.js 16 with React 19 and TypeScript, built as static files (`output: "export"`).
- **Backend:** PHP with a MySQL database, in the `api/` folder.
- **Hosting:** an ordinary Iranian cPanel host that runs PHP but not Node.js. Node.js is needed only on the computer that builds the site.
- **Login codes:** sent through SMS.ir.

## 2. See it running

- **Live site:** https://atiehprint.com once this version is uploaded. Until then the live site runs the previous version, which looks the same.
- **On your computer:** see [section 5](#5-run-it-on-your-computer). With your own mobile number set as admin, you can try every screen. To see another role, put a second number in the settings file with that role.

| Role | What it can do |
|---|---|
| مدیر کل (admin) | Everything in the staff panel |
| کارشناس فروش (sales) | Requests and users, without changing roles |
| طراح (designer) | Only requests that need design or redesign |
| مدیر محتوا (content) | Products, filters, articles, samples, site texts |
| مشتری (customer) | Customer panel only; any number not listed as staff |

## 3. How the project is built

- `npm run build` turns the React pages into plain files in `out/`.
- `npm run package` puts those files together with `api/` and `.htaccess` into `dist/chap-atieh-site.zip`. That zip is what goes into `public_html`.
- On the host, `.htaccess` sends every page address to `api/page.php`. It serves the right built page and puts the site content and the signed-in user into it, so the first screen needs no extra request. For products and articles it also writes the page title and description for Google. Details: [API.md → Pages and addresses](API.md#pages-and-addresses).
- In the browser the pages are ordinary React client components. They read data from the `useSite()` context and change it through the PHP API.

**The look is plain CSS.** The current design is three global stylesheets:
- `styles/site.css` — the shared system: colours, fonts, radii and spacing as variables at the top; buttons, tiles, side bar, top bar, mobile bottom bar, footer.
- `styles/home.css` — the home page.
- `styles/app.css` — everything else.

You may keep them, rewrite them, or move to CSS Modules or Tailwind. Whatever you choose must build into the static export and load no files from other domains.

## 4. What must not change

| Item | Why |
|---|---|
| The `api/` folder | The server. If you need a change, ask ([section 16](#16-if-you-need-something-from-the-server)). |
| `.htaccess` | Sends page addresses to `api/page.php` and keeps private files private. |
| `output: "export"` in `next.config.ts` | The host cannot run Node.js. The build must stay plain files. |
| The `<script id="atieh-data">` contract | `api/page.php` writes the site content there; `lib/site.tsx` reads it. |
| Same domain | The pages and `api/` must be served from the same domain. The server refuses calls from other domains, and the login cookie would not be sent anyway. |
| No secrets in the frontend | No API keys, tokens or passwords in JavaScript or `NEXT_PUBLIC_` variables. The SMS key lives only in a server file that is not in the repository. |
| No `api/config.php` in git | It holds the database password and the SMS key. It is ignored by git; keep it that way. |

## 5. Run it on your computer

You need:
- **Node.js 20.9 or newer**, for the frontend;
- **PHP 7.4 or newer** with the `pdo_mysql`, `curl` and `mbstring` extensions;
- **MySQL or MariaDB**.

1. Create an empty database and a user for it.
2. Copy `api/config.sample.php` to `api/config.php` and fill in:
   - `db` — database name, user and password;
   - `sms.driver` — set it to `'log'`. No SMS is sent; the login code is printed in the PHP terminal instead;
   - `staff` — your own mobile number with the role `'admin'`, so you can open the staff panel;
   - `setup_key` — any word.
3. Install the frontend packages once:

```bash
npm install
```

4. Start the PHP server (first terminal, project folder):

```bash
php -S localhost:8000 tools/dev-router.php
```

5. Start Next.js (second terminal):

```bash
npm run dev
```

6. Open **http://localhost:3000**. Next.js forwards `/api` and `/uploads` to the PHP server. Use `localhost`, not `127.0.0.1`: the server checks that a form was sent from the same host name.
7. Sign in with your number. Read the code from the PHP terminal, on a line that starts with `[atieh]`.

Tables are created on first use, and the site content (products, forms, filters, articles, samples, texts) is filled in from `api/seed.json` the first time. There are no requests or customers until you create some; sign in with a second number to act as a customer.

After that, each file in `api/imports/` is applied once per server (recorded in `meta` as `import:<file name>`). An import only adds: products whose id is missing, new choices in fields that still exist, new filter options. It never overwrites or brings back what an admin edited or deleted. `2026-12-products.json` added 9 products (تراکت، کارت دعوت، کارت تبریک و پستال، سررسید، پلنر، بنر، رول‌آپ و استند، شاسی و فوم‌برد، چاپ روی بوم), more choices for 15 existing products, the category «چاپ بزرگ و نمایشگاهی» (`c4`), and removed choice fields that had no choices. The new products have no photos yet: upload Chap Atieh's own in the admin panel. Their minimum order, delivery times and texts are starting values to check. `2026-12-clients.json` replaced the client logos with the 13 partner brands the owner supplied, but only where the list was still the old default one (`clients.ifLogos`); a list the admin had changed keeps its logos and gets only the missing new ones at the end. `2026-12-short-run.json` (runs after those two) added 18 digital-print products (گواهینامه، تقویم دیواری تک‌برگ، مجله، چاپ کتاب، جزوه، گالینگور، کارت آویز گردنی، چاپ ریسوگراف، زیر بشقابی، پرینت رنگی و سیاه‌وسفید، کاغذ کفی کارواش، سرنسخه، کارت PVC، کارت تخفیف، کارت باشگاه مشتریان، کارت گارانتی، کارت وفاداری، کارت رفاهی) with their order fields but no photos and no description, more choices for 14 existing products, and the category «چاپ دیجیتال» (`c5`) on all 32 of them. Listings that differed only in material became one product with those materials as choices (for example the PVC cards). Their delivery times, print runs and minimum orders are starting values for the owner to check. The product page hides «درباره …» while a product has no description.

**To see the built site the way the host serves it:**

```bash
npm run build
```

Then open http://localhost:8000 while the PHP server is running; it serves the built pages from `out/`.

**The install check:** http://localhost:8000/api/index.php?r=check&key=YOUR_WORD lists what is right and what is missing. With `driver = log`, the SMS line is marked as a problem; on your own computer that is expected.

## 6. Where things are

| Path | What it is |
|---|---|
| `app/` | One folder per address. Each `page.tsx` only sets the title and renders a component from `components/pages/`. `layout.tsx` loads the styles and the frame. |
| `components/pages/` | The pages: `home`, `products`, `product` (with the request form), `info` (samples, articles, FAQ, about, contact), `login`, `panel`, `admin-requests`, `admin-content`, `admin-users`. |
| `components/Shell.tsx` | Side bar, top bar with product search, mobile bottom bar, footer. |
| `components/fields.tsx` | The form engine: draws any product form from its field list, reads and checks values, picks files and uploads them with progress. |
| `components/request.tsx` | A request's card, steps, quote, answers and history (customer and staff panels). |
| `components/admin/common.tsx` | Staff panel frame, role check, list editors, image library. |
| `components/ui.tsx`, `Icon.tsx`, `Overlays.tsx`, `Live.tsx` | Shared pieces, icons, toasts and dialogs, scroll reveals and counters. |
| `lib/site.tsx` | `useSite()`: site content, signed-in user, their requests; `reload()`, `loadMy()`, `can(cap)`. |
| `lib/api.ts` | Every call to the PHP server, chunked file upload, image upload. |
| `lib/format.ts` | Persian digits, money, file size, Jalali dates, Telegram links (`tg`), `srcSet()` and `dims()` for images that have smaller versions. |
| `lib/variants.ts` | Generated by `scripts/images.mjs` before every `npm run build`: each image in `public/assets` with its size and smaller versions. Do not edit by hand. Images uploaded from the admin panel get theirs from the server (`site.imgs`). |
| `components/Link.tsx` | The site's link. It prefetches the next page only on hover or touch, not for every link on screen. Use it instead of `next/link`. |
| `lib/jalali.ts` | Jalali calendar maths for the date picker (month lengths, leap years, weekday of the first day, conversion to Gregorian). |
| `lib/constants.ts`, `lib/types.ts`, `lib/static.ts` | Statuses and roles, data shapes, fixed texts (hero lines, the seven steps, the numbers strip). |
| `styles/` | The CSS. |
| `public/assets/` | Logo, photos, client logos, fonts, and the smaller versions of the photos (`name-400.webp`, `name-800.webp`) and icons, made automatically before every build (`scripts/images.mjs`). |
| `tests/` | Automated test suites (server, content, browser, speed, admin) and how to run them locally: `tests/README.md`. |
| `.claude/skills/chap-atieh/SKILL.md` | Short handover for AI agents and developers: rules, architecture, database, SMS, deployment, open items. |
| `api/` | The PHP server (do not change); `api/page.php` serves pages; `api/seed.json` is the content a fresh server starts with; `api/imports/*.json` are one-time content additions applied after it. |
| `scripts/package.mjs`, `tools/dev-router.php` | Packaging for the host; PHP's built-in server for development. |

How the pages are organised: a page reads what it shows from `useSite()`. A change goes through `api()`. Then the page uses the server's reply to update what it shows: content saves return the fresh content, and request actions return the updated request.

## 7. Screens and features

Everything below works today. A redesign must keep all of it. Open the preview next to this list.

### Shared frame

- Desktop: a narrow side bar with the logo, the six sections (home, products, samples, articles, about, contact) and the account; and a top bar with a product search box, the phone number and the login/account button.
- Mobile: a bottom bar with home, products, samples, articles and the account (the owner specifically wants this kept). About, contact and FAQ are reached from the footer.
- Footer with a line about the business, section links, phone number and address; the bottom line has the copyright, a short tagline and the credit «طراحی و پیاده‌سازی: Ravand» linking to https://ravand.dev (keep it).
- The signed-in user sees their name and a way into their panel; staff also see a way into the staff panel.
- The search box in the top bar searches products from any page and lands on the products page.

### Public site

| Screen | Address today | Contents |
|---|---|---|
| Home | `/` | Hero with the logo, headline, two buttons over a faint photo; numbers strip; best-selling products (the up to 9 the admin picked, in that order) with category chips and a "see all" tile; «همکاری با برندهای برتر»: the client logos in two rows that move all the time, the first left to right and the second right to left (paused under the mouse; still and wrapped when the visitor has reduced motion turned on; a list of fewer than 6 logos makes one row); sample work mosaic; the seven steps from consultation to delivery as tiles (number, title, a description the admin can edit) plus a tile leading to the request form; contact band with phone and Telegram. Articles and FAQs have their own pages. |
| Products | `/products`, `/products?f=<option id>` | Category tiles (first filter group, one choice); a bar with a «فیلترها» button (showing how many filters are on), the result count, the chosen filters as chips you can remove, and "clear all"; product cards. The button opens a panel from the side with every filter group, each option with its one-line explanation and how many products it matches, and a "show N products" button. The second address opens with that option already chosen; the top search box adds `?q=`. |
| Product | `/product/<id>` | Category tag, gallery, summary, minimum order, specifications, price (none, fixed or a range), optional notice board, a Telegram button, the request form, then the product description, then related products |
| Samples | `/samples` | Gallery with tags as filters and a larger view |
| Articles | `/articles`, `/articles/<id>` | List, and the article with headings, lists and paragraphs |
| FAQ, About, Contact | `/faq`, `/about`, `/contact` | About has the text and the client logos. Contact shows phone, Telegram, email, both addresses, hours and social links as icons (Instagram, Telegram, Bale, Eitaa). The experts sections were removed from About and Contact at the owner's request (December 2026); their data is still stored and could be shown again. |
| Not found | any unknown address | A friendly page with a way home (status 404) |

**The request form** is the heart of the site.

- It is built from the product's own field list, which the admin defines. Eleven field types: short text, long text, number, drop-down, single choice, multiple choice, tick box, Jalali date, files, size with two numbers, size with three numbers (each with its own labels and unit). A field can be required, can carry a help line, and can be half-width.
- The fields are shown in short titled groups: order details, files, notes.
- Jalali dates are picked from one small calendar (month and year can be chosen from lists).
- A field's error appears when the customer leaves it, and goes away as soon as it is corrected. Empty required fields are only flagged on "send".
- Files can be dropped onto the file area or chosen.
- If the product allows it, the customer can tick "I need design or redesign", describe it and attach reference files.
- Files show name and size, can be removed before sending, and upload with a percentage when the form is sent.
- A visitor who is not signed in can fill in the form first. On "send" they are taken to login, and the form comes back filled in afterwards (including chosen files, as long as the page was not reloaded).
- After sending, the customer sees the request code (`AT-1001`) and a link to follow it.

### Login

1. Mobile number.
2. Code (five digits by default; the number of boxes comes from the server), with a countdown to "send again", a way to change the number, and a count of tries left after a wrong code.
3. First time only: name and family name (required); gender, Jalali birth date, email, company, city, address (optional).

Afterwards the user returns to where they were going.

### Customer panel

| Screen | Address today | Contents |
|---|---|---|
| Overview | `/panel` | Four counts (open, waiting for the customer, delivered, all), a banner for requests waiting for a corrected file, the latest requests, the latest notices |
| Requests | `/panel/requests` | All requests with status, filter by status |
| One request | `/panel/requests/<id>` | Status, the answers as sent, files (downloadable), the quote if there is one, the full history with staff notes; **cancel** while it is waiting for review; **upload corrected files** when a redesign is asked for; **order again** (opens the product form filled in with the same answers) |
| Notices | `/panel/notices` | Each change staff make; mark one or all as read; link to the request |
| Files | `/panel/files` | Every file the customer has sent, with its request |
| Account | `/panel/account` | Edit details (the phone number cannot be changed), recent sign-ins, sign out |

### Staff panel

What a staff member sees depends on their permissions (`caps`), which come from the server. The menu shows only what they may open, and the server refuses the rest in any case.

| Screen | Address today | Needs | Contents |
|---|---|---|---|
| Dashboard | `/admin` | any staff role | Counts by status, latest requests, number of customers — each only if allowed |
| Requests | `/admin/requests` | `requests` or `requests.design` | Search (code, product, customer, phone, company), filter chips with counts, "show more" paging |
| One request | `/admin/requests/<id>` | same | Customer details, answers, files, history; **change status** with an optional message, **enter a quote** (amount in tomans, working days, note), **ask for redesign**, **write a note**. The designer can only ask for redesign and write notes. |
| Products | `/admin/products` | `products` | Table with "shown on site" and "on home page" switches, edit, delete, new |
| Product editor | `/admin/products/<id>` (`new` for a new one) | `products` | Name, summary, description, images (upload, order), minimum order, specifications, filters, price mode, notice board, design option, and the **form builder**: add, remove, reorder fields; set type, label, required, width, help, options, size labels and unit; with a live preview |
| Filters | `/admin/filters` | `filters` | Groups and options, each option with an explanation |
| Users | `/admin/users`, `/admin/users/<id>` | `users` | Search, filter by role, add a user by phone number, a user's details and requests. Changing a role needs `users.edit` (admin only). You cannot change your own role, nor one that is fixed in the server settings (shown as locked). On staff who see orders (admin, sales, designer), a «پیامک سفارش تازه» switch chooses who gets a text for each new order; only the admin can change it. |
| Articles | `/admin/articles`, `/admin/articles/<id>` (`new` for a new one) | `articles` | List with publish switch; editor with title, tag, picture, reading time, summary, body |
| Samples | `/admin/samples` | `samples` | Add, remove, reorder; title, tag, picture, "on home page" |
| Site content | `/admin/content` | `content` | Home page products (at most 9, with a counter) and their order, the descriptions of the seven order steps, FAQs, About text, contact details and social links, client logos (the experts tab was removed with the experts sections) |

Deleting anything asks for confirmation first, in a dialog that matches the site (no browser `confirm`).

## 8. States every screen needs

The current site has all of these. Please design them rather than leave them to chance.

| State | Where | Notes |
|---|---|---|
| **Loading** | Every page that asks the server | Keep the frame in place and show progress inside it. On a slow mobile connection this can last seconds. |
| **Empty** | Lists: no requests yet, no notices, no search results, no files | Say what will appear here and offer the next step. |
| **Server or network error** | Anywhere | Show the server's `message` and a "try again" button. Never a blank page. |
| **Field errors** | Every form | Under the field, in Persian, with focus moved to the first one. The server names the field in `field`. |
| **Busy button** | Every send or save | Disabled while working, so a double tap cannot send twice. |
| **Upload progress** | Request form, corrected files | Percentage; if the connection drops the upload resumes; a clear message if it finally fails. Files can be up to 200 MB. |
| **Success** | After every action | A short confirmation; after a request is sent, the code and a link. |
| **Session ended** | Any page behind login | When the server answers `auth`, send the user to login and bring them back afterwards. |
| **No access** | Staff pages | A staff member who opens a page they may not see gets a clear message, not an error. |
| **Not found** | A request, product or article that no longer exists | |
| **Waiting for the code** | Login | Countdown, "send again", too many tries. |
| **Locked items** | Users | A role that cannot be changed, with the reason. |

## 9. Business rules that are fixed

These were decided with the owner. Please do not design around them.

- One product per request. No basket.
- The quote is shown to the customer for information. It is not accepted or paid on the site.
- Staff write notes to the customer. The customer cannot reply on the site; they phone or use Telegram.
- Seven statuses, in this order: در انتظار بررسی، در حال بررسی، نیاز به بازطراحی، تأیید شده، در حال چاپ، تحویل شده، لغو شده. Each should have its own recognisable colour or mark.
- The admin decides for each product whether a price is shown: none, a fixed price, or a range.
- The customer can cancel only before review starts, and can send new files only when a redesign has been asked for.
- A request cannot be edited after it is sent.
- The hero wording, the seven steps and the general order of the home page were approved by the owner. Check with them before changing these.
- Contact by message is through Telegram (no WhatsApp). The numbers come from the contact details and from each expert.
- Keep the look plain: little decoration, modest spacing, short animations.
- On phones forms are one column with large fields (16 px text so the phone does not zoom), and the send button stays in view.

## 10. Language and formats

- **Persian only, right to left.** `<html lang="fa" dir="rtl">`. Use logical CSS properties (`margin-inline-start`, `inset-inline-end`…) so nothing is mirrored by hand.
- **Digits are shown in Persian** (۰۱۲۳۴۵۶۷۸۹), including prices, counts, dates, phone numbers and request codes. The server sends and accepts Latin digits; convert for display, and accept either when the user types.
- **Numbers that are typed left to right stay left to right** inside right-to-left text: phone numbers, email addresses, request codes, sizes such as ۲۱ × ۲۹٫۷. Wrap them with `dir="ltr"` or `unicode-bidi: isolate`.
- **Dates are Jalali** (۱۴۰۵/۰۹/۲۱). The server sends UTC timestamps; convert them for display. `lib/format.ts` has small functions for this (`jdate`, `jtime`, `ago`) built on the browser's own `Intl` calendar support, so no library is needed. Date fields open a small Jalali calendar (with month and year lists) and send text like `1405/11/20`.
- **Money is in tomans** with a thousands separator: ۱۸٬۵۰۰٬۰۰۰ تومان.
- **Mobile numbers** are Iranian: eleven digits starting with ۰۹. Phone inputs should open the number keypad (`inputmode="numeric"`), and the code field should offer the code from the SMS (`autocomplete="one-time-code"`).
- **Wording.** Plain, polite, short Persian. The existing texts were reviewed by the owner; reuse them. Use the half-space (‌) where Persian needs it (می‌شود، نمونه‌ها).
- **Text comes from people.** Product names, notes and answers are typed by staff and customers. Always escape them before putting them in the page; never insert them as HTML.

## 11. Brand

- **Logo:** `assets/logo.png`. Use it as it is. Do not redraw, recolour or crop it, and keep clear space around it.
- **Colours** come from the logo and are the whole palette. The owner asked that no other hues be added.

| Name | Value | Use |
|---|---|---|
| Teal | `#00adb5` | Main buttons, selected state. Text on it is black. |
| Deep teal | `#00666c` | Links and teal text on light backgrounds |
| Copper | `#bd7443` | Accent. Text on it is black. |
| Deep copper | `#99592d` | Copper text on light backgrounds |
| Sand | `#e6b28e` | Highlights on dark backgrounds |
| Ink | `#221c18` | Text, dark surfaces |
| Paper | `#fdfcf9`, `#f5f1ec` | Backgrounds |

  Tints of these (as in `styles/site.css`) are fine. Keep text contrast at 4.5:1 or better; that is why text on teal and copper is black, not white.

- **Fonts:** headings in **Modam**, text in **Yekan Bakh**, both in `public/assets/fonts/`. They are commercial fonts licensed to the business for this website. Do not copy them into other projects, and do not replace them without asking. Vazirmatn (free) is the fallback.
- **Character:** modern, confident, generous spacing, rounded tiles, with motion that has a purpose (reveals on scroll, the hero entrance, hover and press feedback). The owner likes animation, so keep it, but honour `prefers-reduced-motion`.
- **Photos:** the product photos and client logos in `public/assets/` are the business's own. The hero background is `public/assets/img/hero-press.webp`. When a photo in `public/assets` is added or replaced, the next `npm run build` makes its smaller versions and updates `lib/variants.ts` by itself. Photos uploaded from the admin panel get their smaller versions from the PHP server when they are uploaded.

## 12. Technical rules

- **Everything is served from the site's own domain.** No Google Fonts, no CDN scripts or styles, no third-party embeds, trackers or map widgets without asking first. Many outside services are slow or blocked in Iran, or block Iranian visitors; a page that waits for one of them hangs.
- **Fast on slow mobile data.** Most visitors are on phones. Aim for a first view under about 300 KB before photos, lazy-load images below the fold, give images `width` and `height`, prefer WebP, and load only the font weights you use.
- **The first screen appears without waiting for the scripts.** Do not hide what is on the first screen behind a fade that starts from opacity 0 or waits for JavaScript: it delays the largest element and lowers the Lighthouse score. Fades on scroll (`data-reveal`) only apply below the first screen; the page-change animation runs only after the first page. Decorative photos load after the page is ready or with `fetchPriority="low"`. Current Lighthouse (phone, simulated slow 4G): home, products, a product, contact and FAQ 90 to 95; samples about 89; about and articles 86 to 87, because their main text comes from the database. Desktop 99 to 100.
- **Phone first.** Design at 360 px wide first, then up to large desktop. Touch targets at least 44 px. Nothing depends on hover.
- **Browsers:** current Chrome, Samsung Internet, Firefox, Safari on iOS 15 and later, and desktop Edge. No Internet Explorer.
- **Accessible.** Real buttons and links, labels on every input, visible focus, dialogs that trap and return focus, `alt` text on meaningful images, status not shown by colour alone.
- **No browser dialogs.** Use in-page dialogs and toasts, not `alert`, `confirm` or `prompt`.
- **Browser storage.** At most a draft of an unfinished form. Never the user, their role, their requests, or anything that decides what they may see.
- **Hiding is not protecting.** The server checks every call. Hide what a role may not use so the screen is tidy, and still handle a `forbidden` answer politely.
- **Images staff upload** are sent to the server and come back as a path like `uploads/3f9c….webp`; shrink large photos in the browser first (the current site limits them to 1600 px).
- **No build output in git.** `out/`, `dist/`, `.next/` and `node_modules/` are ignored; commit the source only.
- **Static export only.** The project is built with `output: "export"`. These Next.js features need a Node.js server and are not available: Server Actions, Route Handlers that read the request, `cookies()` / `headers()`, middleware / `proxy`, rewrites and redirects in `next.config.ts` (except the dev-only ones already there), incremental regeneration, and `next/image` with its default loader. Use client components and the PHP API instead.
- **Pages with an id in the address** (`/product/<id>` …) are built once as a template with the id `_`; the page reads the real id with `useRouteId()`. Adding one means adding the folder to `DYNAMIC` in `next.config.ts` and to `DYNAMIC_PAGES` in `api/page.php`.

## 13. Addresses and search engines

Pages have real addresses (`/products`, `/product/catalog`, `/articles/offset-vs-digital`). `api/page.php` gives every product and article page its own title, description, preview image and structured data. It answers 404 for items that do not exist. It also serves `/sitemap.xml` and `/robots.txt`.

The panels (`/panel…`, `/admin…`) and `/login` are marked `noindex` and are excluded in `robots.txt`.

If you change or add addresses, keep the old ones working (or tell the owner), and update `api/page.php` and `next.config.ts` as described in [section 12](#12-technical-rules).

## 14. What to hand back

1. **The source**, as a branch or pull request on this repository.
2. **Confirmation that it builds:** `npm run typecheck`, `npm run build` and `npm run package` succeed.
3. **The list of anything you changed outside the look**: new addresses, renamed files, removed features, new browser storage, new packages.
4. **Anything you need from the server** that does not exist yet.
5. **New assets and their licences**: fonts, icons, illustrations, photos. Only assets the business may use commercially.
6. Design files (Figma or similar) if you made them. Welcome, not required.

## 15. Checklist before you hand back

Try each of these on your computer with the PHP server running, on a phone-sized screen and on a desktop screen. Then run `npm run build` and check the same pages through `php -S localhost:8000 tools/dev-router.php`, which serves the built files the way the host does.

**Visitor**
- [ ] Home, products, a product, samples, articles, an article, FAQ, about and contact all show the server's content.
- [ ] Filters and search on the products page work, and `/products?f=<option id>` opens pre-filtered.
- [ ] Moving between pages with links does not reload the whole page, and every product, article, request and user address also works when opened directly or refreshed.
- [ ] A hidden product and an unpublished article do not appear.

**Customer**
- [ ] Sign in with a new number, complete the details form, land where you were going.
- [ ] Wrong code, expired code and "send again" each show the right message.
- [ ] Fill in a product form while signed out, sign in, and find the form still filled in.
- [ ] Send a request with every field type, including two files, one of them larger than 20 MB. Progress is shown.
- [ ] Leave a required field empty: the message appears under that field.
- [ ] The request appears in the panel with the right answers; the files download.
- [ ] Cancel a waiting request.
- [ ] After staff ask for a redesign: the notice arrives, upload a corrected file, the status changes.
- [ ] Order again from an old request.
- [ ] Edit account details. Sign out.

**Staff** (put your number under `staff` in `api/config.php`, once for each role)
- [ ] Admin: every menu item opens.
- [ ] Change a status, enter a quote, ask for a redesign, write a note. Each shows in the history and reaches the customer as a notice.
- [ ] Search and filter the request list; "show more" loads the next page.
- [ ] Create a product with a picture and a form that uses every field type; hide it; show it; put it on the home page; delete it.
- [ ] Edit filters, an article, samples, FAQs, contact details and client logos; each change shows on the public site.
- [ ] Add a user; change a role; your own role and a locked role cannot be changed.
- [ ] Sales: sees requests and users, cannot change roles, cannot open content pages.
- [ ] Designer: sees only requests that need design; can ask for redesign and write notes, nothing else.
- [ ] Content manager: sees the content pages, not requests or users.

**Everywhere**
- [ ] Stop the PHP server and click around: every page shows an error with "try again", none stays blank.
- [ ] Delete the `atieh_sid` cookie while in the panel: the next action sends you to login.
- [ ] Nothing in the browser's network panel is loaded from another domain.
- [ ] Nothing about the user is in `localStorage` after signing in.
- [ ] No errors in the browser console.
- [ ] `npm run typecheck` and `npm run build` finish without errors.

## 16. If you need something from the server

Do not edit `api/`. Write down what you need — the screen, what it should show or do, and the data you expect back — and send it to the owner, who will pass it to the backend developer. New fields and routes are usually quick to add. Things that are larger pieces of work and need a decision from the owner first: online payment, customer replies to notes, accepting a quote on the site, live notifications, and a second language.
