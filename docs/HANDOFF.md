# Chap Atieh — brief for the designer / frontend developer

This repository holds a finished, working website for **چاپ آتیه | چاپ افست و تبلیغات**, an offset printing house in Tehran. You are being asked to redesign its look and feel. The server side is done and stays as it is; your work is everything the visitor sees.

Read this page first. The second document, [API.md](API.md), lists every server call and is the reference while you build.

**Contents**

1. [What exists today](#1-what-exists-today)
2. [See it running](#2-see-it-running)
3. [Two ways to deliver](#3-two-ways-to-deliver)
4. [What must not change](#4-what-must-not-change)
5. [Run it on your computer](#5-run-it-on-your-computer)
6. [How the pages talk to the server](#6-how-the-pages-talk-to-the-server)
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

**Technology.** The pages are plain HTML, CSS and JavaScript with no framework and no build step. The server is PHP with a MySQL database, made for ordinary Iranian shared hosting (cPanel or DirectAdmin). Login codes go out through SMS.ir.

**Two modes.** The same pages run in two ways, and you will use both:

- **Demo mode** — no server at all. Sample data lives in the browser, the login code is shown on screen, and five sample accounts let you try every role. This is what runs on the public preview link.
- **Live mode** — connected to the PHP server. Real SMS login, real data, real file uploads. This is what the business will use.

The mode is decided by one small file, `js/config.js` (see [section 6](#6-how-the-pages-talk-to-the-server)).

## 2. See it running

Preview (demo mode): **https://kiankanzi.github.io/chap-atieh/**

On the login page, tap a role to fill in its number. The code appears on the same page.

| Number | Role | What it can do |
|---|---|---|
| `09120000001` | مدیر کل (admin) | Everything in the staff panel |
| `09120000002` | کارشناس فروش (sales) | Requests and users, without changing roles |
| `09120000003` | طراح (designer) | Only requests that need design or redesign |
| `09120000004` | مدیر محتوا (content) | Products, filters, articles, samples, site texts |
| `09120000005` | مشتری (customer) | Customer panel with three sample requests |

Any other number creates a new customer and shows the "complete your details" form.

Please go through every role before you start. Changes you make in demo mode stay in your own browser; "بازنشانی" in the staff panel's site content page restores the sample data.

## 3. Two ways to deliver

Pick one and tell the owner which.

### Option A — restyle what is here

Keep the JavaScript, change the CSS and the HTML that the page files produce. This is the quick route and nothing can break on the server side.

- Colours, fonts, radii and spacing are variables at the top of `css/site.css`.
- `css/site.css` is the shared system (buttons, tiles, side bar, top bar, mobile bottom bar, footer). `css/home.css` is the home page. `css/app.css` is everything else.
- Each page's markup is a template string in `js/home.js`, `js/public.js`, `js/auth.js`, `js/panel.js` or `js/admin.js`. You can rewrite the markup freely as long as the `id`s and `data-…` attributes the scripts look for are still there.

### Option B — rebuild the frontend

Build a new frontend with the tools you prefer (React, Vue, Svelte, Astro…). You are free to, on three conditions:

1. **The result is static files.** The build must produce plain HTML, CSS and JavaScript that are uploaded to the host. The host runs PHP only; there is no Node.js on it, so no server-side rendering and no Next.js or Nuxt server.
2. **It uses the existing API, unchanged**, as described in [API.md](API.md).
3. **It covers every screen and state in sections 7 and 8.**

In this case treat the current site as a working specification: when you are unsure how something should behave, do what it does.

## 4. What must not change

| Item | Why |
|---|---|
| The `api/` folder | The server. If you need a change, ask ([section 16](#16-if-you-need-something-from-the-server)). |
| `.htaccess` in the site root and in `api/` | Turns live mode on and keeps private files private. If your build needs its own rules, add them; do not remove these. |
| The address `js/config.js` and what it sets | On the real host the server generates this file. Your pages must load it before your own scripts and read the server address from it. |
| Same domain | The pages and `api/` must be served from the same domain. The server refuses calls from other domains, and the login cookie would not be sent anyway. |
| No secrets in the frontend | No API keys, tokens or passwords in JavaScript. The SMS key lives only in a server file that is not in the repository. |
| No `api/config.php` in git | It holds the database password and the SMS key. It is ignored by git; keep it that way. |

## 5. Run it on your computer

### Demo mode (no server)

Any static file server works, for example:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

### Live mode (with the server)

You need PHP 7.4 or newer with the `pdo_mysql`, `curl` and `mbstring` extensions, and MySQL or MariaDB.

1. Create an empty database and a user for it.
2. Copy `api/config.sample.php` to `api/config.php` and fill in:
   - `db` — database name, user and password;
   - `sms.driver` — set it to `'log'`. No SMS is sent; the login code is printed in the terminal instead;
   - `staff` — your own mobile number with the role `'admin'`, so you can open the staff panel;
   - `setup_key` — any word.
3. Start the built-in PHP server from the project folder:

```bash
php -S localhost:8000 tools/dev-router.php
```

4. Open `http://localhost:8000/api/index.php?r=check&key=YOUR_WORD`. It lists what is right and what is missing. (With `driver = log` the SMS line is marked as a problem; on your own computer that is expected.)
5. Open `http://localhost:8000`. The login page no longer shows the sample accounts. Enter your number, then read the code from the terminal: a line that starts with `[atieh]`.

Tables are created on first use, and the site content (products, forms, filters, articles, samples, texts) is filled in from `api/seed.json` the first time. There are no requests or customers until you create some; sign in with a second number to act as a customer.

`tools/dev-router.php` does for PHP's built-in server what `.htaccess` does on the host. If you use Apache locally, you do not need it.

### If you use a framework dev server (Option B)

Your dev server runs on one port and PHP on another, so forward two paths from the dev server to PHP:

- `/api` → the PHP server
- `/js/config.js` → the PHP server

Keep the original `Host` header when forwarding (in Vite: `changeOrigin: false`). The server compares the page's origin with the host it was called on, and refuses POSTs when they differ.

## 6. How the pages talk to the server

The whole contract is in [API.md](API.md). The short version:

- The page loads `js/config.js` first. It sets `window.ATIEH_CONFIG = { api: "api/index.php", digits: 5 }` in live mode, and `api: ""` in demo mode.
- Every call goes to `api/index.php?r=<route>` and answers JSON with `ok: true` or `ok: false` plus a Persian `message` you can show as it is.
- Login sets a cookie the browser handles by itself. JavaScript never sees a token and stores nothing about the user.
- Every POST carries the header `X-Requested-With: atieh`.
- Large files are uploaded in pieces, with progress and resume. API.md has a ready-made function.

**Where to look in the current code**

| File | What it is |
|---|---|
| `js/server.js` | The live-mode client: every server call in about 200 lines. Copy from it. |
| `js/store.js` | The data the pages read, Jalali dates, Persian digits, permissions, and the demo-mode versions of every action. |
| `js/seed.js` | Demo data, and the fixed texts that are not editable from the panel (hero lines, the seven steps, the numbers strip). |
| `js/site.js` | Page frame, router, the form engine that draws a product's form from its field list, dialogs, toasts, file picking and upload progress. |
| `js/home.js`, `js/public.js`, `js/auth.js`, `js/panel.js`, `js/admin.js` | The pages. |
| `api/seed.json` | The content a fresh server starts with (built from `js/seed.js` by `tools/build-seed.js`). |

How the current pages are organised, in case you keep or imitate it: pages read from one in-memory object (`DB.db`) and never call the server directly. Every change goes through a function in `DB.act` (for example `DB.act.createRequest`), which has a browser-only version for demo mode and a server version for live mode. That is why one set of pages serves both modes.

**Do you need to keep demo mode?** With Option A you get it for free. With Option B it is optional, but the owner uses the public preview to show the site, so ask before dropping it.

## 7. Screens and features

Everything below works today. A redesign must keep all of it. Open the preview next to this list.

### Shared frame

- Desktop: a narrow side bar with the logo, the six sections (home, products, samples, articles, about, contact) and the account; and a top bar with a product search box, the phone number and the login/account button.
- Mobile: a bottom bar with home, products, samples, articles and the account (the owner specifically wants this kept). About, contact and FAQ are reached from the footer.
- Footer with a line about the business, section links, phone number and address.
- The signed-in user sees their name and a way into their panel; staff also see a way into the staff panel.
- The search box in the top bar searches products from any page and lands on the products page.

### Public site

| Screen | Address today | Contents |
|---|---|---|
| Home | `#home` | Hero with the logo, headline, two buttons and a fan of product cards over a faint photo; numbers strip; best-selling products with category chips and a "see all" tile; sample work mosaic; the seven steps from consultation to delivery; client logos; latest articles and four FAQs side by side; contact band |
| Products | `#products`, `#products-<option id>` | Category tiles (first filter group, one choice), further filters as chips (several choices), the chosen filters with "clear all", result count, product cards, and below them a guide that explains each filter option. The second address opens with that option already chosen. |
| Product | `#product-<id>` | Gallery, summary, minimum order, specifications, price (none, fixed or a range), optional notice board, description, and the request form |
| Samples | `#samples` | Gallery with tags as filters and a larger view |
| Articles | `#articles`, `#article-<id>` | List, and the article with headings, lists and paragraphs |
| FAQ, About, Contact | `#faq`, `#about`, `#contact` | Contact shows phone, WhatsApp, email, both addresses, hours, social links, and the experts with what each one handles |
| Not found | any unknown address | A friendly page with a way home |

**The request form** is the heart of the site.

- It is built from the product's own field list, which the admin defines. Eleven field types: short text, long text, number, drop-down, single choice, multiple choice, tick box, Jalali date, files, size with two numbers, size with three numbers (each with its own labels and unit). A field can be required, can carry a help line, and can be half-width.
- If the product allows it, the customer can tick "I need design or redesign", describe it and attach reference files.
- Files show name and size, can be removed before sending, and upload with a percentage when the form is sent.
- A visitor who is not signed in can fill in the form first. On "send" they are taken to login, and the form comes back filled in afterwards (including chosen files, as long as the page was not reloaded).
- After sending, the customer sees the request code (`AT-1001`) and a link to follow it.

### Login

1. Mobile number.
2. Code (five digits by default; the number of boxes comes from the server), with a countdown to "send again", a way to change the number, and a count of tries left after a wrong code.
3. First time only: name, family name, gender, Jalali birth date (required), and email, company, city, address (optional).

Afterwards the user returns to where they were going.

### Customer panel

| Screen | Address today | Contents |
|---|---|---|
| Overview | `#panel` | Four counts (open, waiting for the customer, delivered, all), a banner for requests waiting for a corrected file, the latest requests, the latest notices |
| Requests | `#panel-requests` | All requests with status, filter by status |
| One request | `#panel-request-<id>` | Status, the answers as sent, files (downloadable), the quote if there is one, the full history with staff notes; **cancel** while it is waiting for review; **upload corrected files** when a redesign is asked for; **order again** (opens the product form filled in with the same answers) |
| Notices | `#panel-notices` | Each change staff make; mark one or all as read; link to the request |
| Files | `#panel-files` | Every file the customer has sent, with its request |
| Account | `#panel-account` | Edit details (the phone number cannot be changed), recent sign-ins, sign out |

### Staff panel

What a staff member sees depends on their permissions (`caps`), which come from the server. The menu shows only what they may open, and the server refuses the rest in any case.

| Screen | Address today | Needs | Contents |
|---|---|---|---|
| Dashboard | `#admin` | any staff role | Counts by status, latest requests, number of customers — each only if allowed |
| Requests | `#admin-requests` | `requests` or `requests.design` | Search (code, product, customer, phone, company), filter chips with counts, "show more" paging |
| One request | `#admin-request-<id>` | same | Customer details, answers, files, history; **change status** with an optional message, **enter a quote** (amount in tomans, working days, note), **ask for redesign**, **write a note**. The designer can only ask for redesign and write notes. |
| Products | `#admin-products` | `products` | Table with "shown on site" and "on home page" switches, edit, delete, new |
| Product editor | `#admin-product-<id>` | `products` | Name, summary, description, images (upload, order), minimum order, specifications, filters, price mode, notice board, design option, and the **form builder**: add, remove, reorder fields; set type, label, required, width, help, options, size labels and unit; with a live preview |
| Filters | `#admin-filters` | `filters` | Groups and options, each option with an explanation |
| Users | `#admin-users`, `#admin-user-<id>` | `users` | Search, filter by role, add a user by phone number, a user's details and requests. Changing a role needs `users.edit` (admin only). You cannot change your own role, nor one that is fixed in the server settings (shown as locked). |
| Articles | `#admin-articles`, `#admin-article-<id>` | `articles` | List with publish switch; editor with title, tag, picture, reading time, summary, body |
| Samples | `#admin-samples` | `samples` | Add, remove, reorder; title, tag, picture, "on home page" |
| Site content | `#admin-content` | `content` | Home page products and their order, FAQs, About text, contact details and social links, experts, client logos |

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
- Staff write notes to the customer. The customer cannot reply on the site; they phone or use WhatsApp.
- Seven statuses, in this order: در انتظار بررسی، در حال بررسی، نیاز به بازطراحی، تأیید شده، در حال چاپ، تحویل شده، لغو شده. Each should have its own recognisable colour or mark.
- The admin decides for each product whether a price is shown: none, a fixed price, or a range.
- The customer can cancel only before review starts, and can send new files only when a redesign has been asked for.
- A request cannot be edited after it is sent.
- The hero wording, the seven steps and the general order of the home page were approved by the owner. Check with them before changing these.

## 10. Language and formats

- **Persian only, right to left.** `<html lang="fa" dir="rtl">`. Use logical CSS properties (`margin-inline-start`, `inset-inline-end`…) so nothing is mirrored by hand.
- **Digits are shown in Persian** (۰۱۲۳۴۵۶۷۸۹), including prices, counts, dates, phone numbers and request codes. The server sends and accepts Latin digits; convert for display, and accept either when the user types.
- **Numbers that are typed left to right stay left to right** inside right-to-left text: phone numbers, email addresses, request codes, sizes such as ۲۱ × ۲۹٫۷. Wrap them with `dir="ltr"` or `unicode-bidi: isolate`.
- **Dates are Jalali** (۱۴۰۵/۰۹/۲۱). The server sends UTC timestamps; convert them for display. `js/store.js` has small functions for this (`DB.jdate`, `DB.jtime`, `DB.ago`) built on the browser's own `Intl` calendar support, so no library is needed. Date fields let the user pick year, month and day in the Jalali calendar and send text like `1405/11/20`.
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

  Tints of these (as in `css/site.css`) are fine. Keep text contrast at 4.5:1 or better; that is why text on teal and copper is black, not white.

- **Fonts:** headings in **Modam**, text in **Yekan Bakh**, both in `assets/fonts/`. They are commercial fonts licensed to the business for this website. Do not copy them into other projects, and do not replace them without asking. Vazirmatn (free) is the fallback.
- **Character:** modern, confident, generous spacing, rounded tiles, with motion that has a purpose (reveals on scroll, the hero entrance, hover and press feedback). The owner likes animation, so keep it, but honour `prefers-reduced-motion`.
- **Photos:** the product photos and client logos in `assets/` are the business's own. The hero background is `assets/img/hero-press.webp`.

## 12. Technical rules

- **Everything is served from the site's own domain.** No Google Fonts, no CDN scripts or styles, no third-party embeds, trackers or map widgets without asking first. Many outside services are slow or blocked in Iran, or block Iranian visitors; a page that waits for one of them hangs.
- **Fast on slow mobile data.** Most visitors are on phones. Aim for a first view under about 300 KB before photos, lazy-load images below the fold, give images `width` and `height`, prefer WebP, and load only the font weights you use.
- **Phone first.** Design at 360 px wide first, then up to large desktop. Touch targets at least 44 px. Nothing depends on hover.
- **Browsers:** current Chrome, Samsung Internet, Firefox, Safari on iOS 15 and later, and desktop Edge. No Internet Explorer.
- **Accessible.** Real buttons and links, labels on every input, visible focus, dialogs that trap and return focus, `alt` text on meaningful images, status not shown by colour alone.
- **No browser dialogs.** Use in-page dialogs and toasts, not `alert`, `confirm` or `prompt`.
- **Browser storage.** At most a draft of an unfinished form. Never the user, their role, their requests, or anything that decides what they may see.
- **Hiding is not protecting.** The server checks every call. Hide what a role may not use so the screen is tidy, and still handle a `forbidden` answer politely.
- **Images staff upload** are sent to the server and come back as a path like `uploads/3f9c….webp`; shrink large photos in the browser first (the current site limits them to 1600 px).
- **No build output in git** unless agreed. If you use a build step, commit the source and say how to build.

## 13. Addresses and search engines

Pages are addressed with a hash today (`/#product-catalog`). It needs nothing from the host, but search engines see one page.

For a printing business, being found for product names matters. If you rebuild (Option B), plan for real addresses — for example `/products`, `/product/catalog`, `/articles/offset-vs-digital` — and give each page its own title and description. The host then needs one rewrite rule to send those addresses to your page, plus a sitemap and page titles filled in by the server; **the backend developer adds these**, so say early which addresses you want.

Keep the panels (`/panel…`, `/admin…`) out of search results.

## 14. What to hand back

1. **The source**, as a branch or pull request on this repository, or a zip of the whole project.
2. **How to build it**, if there is a build step: the exact commands, the Node.js version, and the folder that holds the files to upload.
3. **The list of anything you changed outside the look**: new addresses, renamed files, removed features, new browser storage.
4. **Anything you need from the server** that does not exist yet.
5. **New assets and their licences**: fonts, icons, illustrations, photos. Only assets the business may use commercially.
6. Design files (Figma or similar) if you made them. Welcome, not required.

## 15. Checklist before you hand back

Try each of these in **live mode** on your computer, on a phone-sized screen and on a desktop screen.

**Visitor**
- [ ] Home, products, a product, samples, articles, an article, FAQ, about and contact all show the server's content.
- [ ] Filters and search on the products page work, and `…products-<option id>` opens pre-filtered.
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
- [ ] Edit filters, an article, samples, FAQs, contact details, experts and client logos; each change shows on the public site.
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
- [ ] Demo mode still works (if you kept it).

## 16. If you need something from the server

Do not edit `api/`. Write down what you need — the screen, what it should show or do, and the data you expect back — and send it to the owner, who will pass it to the backend developer. New fields and routes are usually quick to add. Things that are larger pieces of work and need a decision from the owner first: online payment, customer replies to notes, accepting a quote on the site, live notifications, and a second language.
