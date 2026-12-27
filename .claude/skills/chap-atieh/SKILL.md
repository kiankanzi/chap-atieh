---
name: chap-atieh
description: Project knowledge for the Chap Atieh (چاپ آتیه) printing website at atiehprint.com — a Persian, right-to-left Next.js static site on a PHP + MySQL backend on cPanel shared hosting with no Node.js. Use for any work in this repository: pages and design, the PHP API, the database, SMS.ir text messages, images and speed, tests, or updating the live host.
---

# Chap Atieh website — handover

Read this first, then the detailed docs it points to. Last updated 2026-12-13, when the Next.js version went live.

## 1. What this is

- **Business:** چاپ آتیه | چاپ افست و تبلیغات, an offset printing and advertising shop in Tehran. Customers browse products, fill a product-specific request form (with files up to 200 MB), and follow the request in their panel. Staff handle requests, quotes and content in an admin panel. No basket, no online payment.
- **Live site:** https://atiehprint.com on Limoo (limoo.host) shared Linux hosting with cPanel, LiteSpeed, **PHP 8.1**, MySQL. **No Node.js on the host**: Next.js runs only on the build machine.
- **Repository:** github.com/kiankanzi/chap-atieh (public). Work on `main`. Old plain-HTML frontend kept on branch `v1-static-frontend`.
- **Owner:** writes in English; the site is **Persian only**. Explain in plain words, confirm before anything that changes the live site.

## 2. Rules the owner set (do not break)

1. Must stay compatible with standard PHP hosting; never add a Node server or a long-running process.
2. Keep all existing features, routes and design; never replace working code with mocks or simplified versions.
3. Keep the database structure and data compatible (new data goes into existing tables, e.g. new keys in `docs`).
4. Enforce auth, SMS limits, upload limits and sessions on the server.
5. Say clearly which changes are code and which need hosting settings. No strict CSP or HSTS until HTTPS and compatibility are verified.
6. Run the tests and add tests for every change (`tests/`).
7. Never commit `api/config.php` or any secret. The repo is public: no keys, passwords, personal phone numbers or emails in it.
8. Messaging is **Telegram**, not WhatsApp. Keep the UI minimal.
9. "Phase 2" (security headers, CSP, HSTS, HTTPS redirect, session tightening, more speed work) exists only as a **draft plan** in the owner's Claude Docs ("Chap Atieh: Phase 2 plan (draft)"). Do not implement it unless the owner asks.

## 3. Map of the repository

| Path | What |
|---|---|
| `app/` | Next.js App Router routes (one `page.tsx` per address). Dynamic routes are built once as `_` (see §4). |
| `components/pages/` | Page bodies: `home`, `products`, `product` (+ request form), `info` (samples, articles, faq, about, contact), `login`, `panel`, `admin-requests`, `admin-content`, `admin-users`, `not-found` |
| `components/` | `Shell` (side bar, top bar, phone tab bar, footer), `ui` (cards, headers, product image), `fields` (form engine, Jalali date picker, file drop), `request`, `Overlays` (toasts, dialogs), `Live` (scroll reveals, counters), `Link` (hover-only prefetch), `Icon`, `admin/common` |
| `lib/` | `site.tsx` (SiteProvider/useSite), `api.ts` (server calls, chunked upload), `format.ts` (Persian digits, money, Jalali, `tg()`, `srcSet()`, `dims()`), `static.ts` (fixed texts: hero, 7 steps, stats, `VIRTUAL_CONTACT_NUMBER`), `constants.ts`, `types.ts`, `jalali.ts`, `route.ts`, `guard.tsx`, `draft.ts`, `stores.ts`, `variants.ts` (generated) |
| `styles/` | `site.css` (tokens, frame), `home.css`, `app.css` (forms, products, panels, admin) |
| `public/assets/` | Logo, photos (+ generated `-400/-800.webp`), client logos, fonts, icons |
| `api/` | PHP server: `index.php` (router + setup check page), `page.php` (serves pages), `lib/{core,sms,auth,files,site,requests,users}.php`, `schema.sql`, `seed.json`, `config.sample.php` |
| `scripts/` | `package.mjs` (builds `dist/site` + `dist/chap-atieh-site.zip`), `images.mjs` (smaller image versions; runs before every build) |
| `tests/` | All test suites and how to run them (`tests/README.md`) |
| `docs/HANDOFF.md` | Full designer/developer brief: screens, states, business rules, design |
| `docs/API.md` | Every server route, data shapes, errors, page serving, SMS behaviour |
| `README.md` | Persian guide for the owner: building, uploading, settings, SMS templates |
| `AGENTS.md` | Next.js 16 note: read `node_modules/next/dist/docs/` before writing Next code (APIs differ from older versions) |

## 4. Frontend

- **Next.js 16.5.1, React 19.3.1, TypeScript, static export** (`output: "export"` in production, see `next.config.ts`). `npm run dev` serves the pages and rewrites `/api` and `/uploads` to a local PHP server (`npm run php` = `php -S localhost:8000 tools/dev-router.php`).
- **Addresses:** `/`, `/products` (`?f=<option>`, `?q=`), `/product/<id>`, `/samples`, `/articles`, `/articles/<id>`, `/faq`, `/about`, `/contact`, `/login`, `/panel[/requests[/<id>]|/notices|/files|/account]`, `/admin[/requests[/<id>]|/products[/<id>]|/filters|/users[/<id>]|/articles[/<id>]|/samples|/content]`. Old `#hash` links redirect (in `lib/site.tsx`).
- **Dynamic routes** (`product`, `articles`, `panel/requests`, `admin/requests|products|users|articles`) are exported once as `/_`; the page reads the real id with `useRouteId()`. Adding one = add to `DYNAMIC` in `next.config.ts` and `DYNAMIC_PAGES` in `api/page.php`.
- **Data:** `api/page.php` injects `{site, meta, me}` into each page as `<script id="atieh-data">`; `SiteProvider` applies it inside `startTransition` (keeps the main thread free). Without it, the page calls `GET site`. `reload()`/`fresh()` are **stable and single-flight on purpose**: pages call `useEffect(() => fresh(0), [fresh])`; if these functions change identity the page loops requests (a bug fixed on 2026-12-13, covered by `tests/alerts-ui.js`).
- **Links:** always import `Link` from `@/components/Link` (prefetches only on hover/touch). Plain `next/link` would prefetch every visible link through `page.php`.
- **Static HTML before data:** the build has no data, so pages render skeletons first. Keep the first screen visible without JavaScript: page headers render before content; product and products pages render `<img data-lcp="N">` slots that `page.php` fills (§7).

## 5. Design

- **Look:** minimal, calm, generous but not wasteful spacing (`--gap:12px`), rounded tiles (`--r:28px`, small `--r-sm:16px`), side bar 104 px on desktop, dark bottom tab bar on phones (owner wants it kept).
- **Colours (from the logo, `styles/site.css`):** teal `#00adb5` (buttons, selected; text on it is black), teal-deep `#00666c` (links on light), copper `#bd7443`, copper-deep `#99592d`, sand `#e6b28e` (highlights on dark), ink `#221c18`, muted `#635c57`, paper `#fdfcf9` / `#f5f1ec`, lines `#e6e0d9` / `#dad3ca`, danger `#e40014`. Text contrast ≥ 4.5:1.
- **Fonts:** headings **Modam** (`--display`, weights 600/700/800/900, heading weight `--dw:800`), text **Yekan Bakh** (`--font`, 400/500/600–700/800–900), fallback **Vazirmatn** (free). Files in `public/assets/fonts/`. Modam and Yekan Bakh are **commercial fonts licensed to the business for this site only**: do not copy, redistribute or replace them without asking. `font-display: swap`; Regular and Modam ExtraBold are preloaded.
- **Language and formats:** `<html lang="fa" dir="rtl">`, logical CSS properties only (`margin-inline-start`…), Persian digits everywhere (server sends Latin digits; `fa()` converts), Jalali dates (`lib/format.ts`, `lib/jalali.ts`), money in tomans.
- **Motion:** short; scroll reveals (`data-reveal`) only below the first screen; nothing on the first screen starts at opacity 0; honour `prefers-reduced-motion`.
- **Forms:** one column on phones, 16 px inputs (no zoom), sticky send button on phones, errors when leaving a field, product forms grouped (details / files / notes), one Jalali date picker, drag-and-drop files.
- **Home page order:** hero, numbers, best-selling products (the up to 9 the admin picks, `HOME_PRODUCTS_MAX`, enforced on the server too), «همکاری با برندهای برتر» (two logo rows moving in opposite directions, `Clients`/`LogoRow` in `components/ui.tsx`, styles `.cl-*` in `styles/home.css`; speed = seconds per logo `--per` on `.cl-track`, 5.6s desktop and 4.6s on phones, spacing = `.cl` padding and `.cl-rows` gap), sample mosaic, the seven order steps as tiles with admin-editable descriptions (`settings.steps`, fallback texts in `lib/static.ts` `STEPS`), contact band. Product page: details, request form, then the description, then related products. Experts are not shown anywhere (owner's request, December 2026); `docs.experts` data and the `content_save` key still exist.
- **Fixed by the owner:** hero wording, the seven step titles, home section order; Telegram contact (`t.me/+98…` via `tg()`); footer/home addresses and `VIRTUAL_CONTACT_NUMBER` are hard-coded by the owner's choice.

## 6. Server (PHP)

- **Router:** `api/index.php?r=<route>`; `GET_ROUTES` and `POST_ROUTES` (JSON body) at the top; `admin/images/upload` and file chunks are multipart. Every POST must carry `X-Requested-With: atieh` and a same-site `Origin` (`guard_post` in `core.php`). Full list: `docs/API.md`.
- **Auth:** phone + SMS code (5 digits, 120 s, resend after 60 s, 5 tries; 5/hour and 10/day per phone, 30/hour per IP, 2000/day total). Session cookie `atieh_sid` (HttpOnly; only a hash stored), 30 days. Profile: first and last name required; gender, birth date and the rest optional.
- **Roles and permissions** (`ROLE_CAPS` in `core.php`): admin (everything incl. `users.edit`), sales (`requests`, `users`), designer (`requests.design`: only requests that ask for design), content (`products`, `filters`, `articles`, `samples`, `content`), customer. Roles set in `config.php` `staff` are locked; others are stored in `users.role` and changed by the admin.
- **Requests:** statuses `pending → reviewing → revision → approved → printing → delivered`, plus `cancelled`. Codes are `AT-<id>`, ids start at 1001. Customer can cancel only while pending, re-send files only in `revision`; quote is information only; notes go staff → customer.
- **Files:** customer files upload in chunks to a private folder outside `public_html` (`~/atieh-files` on the host), max 200 MB each, 3 GB/day per user, executable types refused, downloaded only through `files/get` by the owner or permitted staff. Site images (`admin/images/upload`) go to public `uploads/`.
- **`api/page.php`:** serves `_pages/*.html` and the Next `.txt` payloads for every address, injects data and SEO (title, description, canonical, Open Graph, JSON-LD per product/article, 404 for missing items), fills photo slots, serves `/sitemap.xml` and `/robots.txt`.
- **Setup check page:** `/api/index.php?r=check&key=<setup_key>` lists PHP, extensions, HTTPS, `.htaccess`, built pages, database, folders, GD/WebP, SMS key and every SMS template's live status in SMS.ir. Empty `setup_key` closes it.

## 7. Database (MySQL, `api/schema.sql`, created on first use; `SCHEMA_VERSION = 2`)

| Table | Holds |
|---|---|
| `meta` | `schema` version, **`secret`** (random server key used to hash codes and sessions — keep it), `seeded`, `seq`, `import:<name>` (one row per applied `api/imports/<name>.json`) |
| `users` | phone (11 digits, unique), names, gender, dob (Jalali text), email, company, city, address, role, profile_done, created_at, last_login_at |
| `otp_codes` | hashed codes, ip, attempts, used, expiry |
| `sessions` | `token_hash`, user, expiry, ip, agent |
| `logins` | sign-in times per user |
| `docs` | key → JSON: `settings` (contact, about, featuredProducts (max 9), steps (7 descriptions)), `filters`, `samples`, `faqs`, `experts`, `clients`, plus `alerts` (`newOrder`: staff user ids) and `sms_templates` (cache of template variables) |
| `products` | id, pos, active, `data` JSON (name, summary, about, images, min, specs, filters, price, notice, design, form fields) |
| `articles` | id, published, published_at, `data` JSON |
| `requests` | user, product id + name, status, for_designer, `answers` JSON snapshot, `design` JSON, `quote` JSON |
| `request_events` | timeline: type, by, status, body, files |
| `notices` | customer notifications |
| `files`, `request_files` | uploaded files and their link to requests |

New stored data goes into `docs` keys or JSON fields, not new columns. `api/seed.json` fills the content of an empty database once. To add content to a live site that already has data, add a file to `api/imports/` (see `2026-12-products.json`, `2026-12-clients.json` and `2026-12-short-run.json`; files run in name order): `apply_imports()` in `api/lib/site.php` runs each file once per install (meta `import:<name>`), adds products whose id is missing at the end of the list, adds options to option fields that still exist (`options`: product id → field id → choices), adds filter options (`filters`) and product filter ids (`productFilters`), with `dropEmptyOptionFields` removes select/radio/checks fields that have no choices, and with `clients` (`ifLogos`, `list`) replaces the logo list only if it still holds exactly the old default logos, otherwise appends the missing ones. It only adds; admin edits and deletions are kept. Store products exactly as `product_clean()` would (data-test saves each one through the admin route and expects no change). Option fields with no choices are also hidden on the product page (`shownFields`) and skipped by `answers_clean`. Products since December 2026: 45 (9 added by `2026-12-products`, without photos, texts written for Chap Atieh; 18 digital-print products added by `2026-12-short-run`, without photos or description, with category `c5` «چاپ دیجیتال», which 14 existing products also got). The product page hides the «درباره …» section when `about` is empty. Contact numbers for Telegram live in the old field name `whatsapp` (kept for compatibility).

## 8. SMS (SMS.ir «ارسال سریع» / `POST https://api.sms.ir/v1/send/verify`, header `X-API-KEY`)

| Message | When | Setting in `config.php` | Template (account in use) | Variables |
|---|---|---|---|---|
| Login code | login | `sms.template_id` + `sms.parameter` = `CODE` | 321989 «AtiehPrint OTP» | `#CODE#` |
| Order received | customer sends an order (also "order again") | `notify.submitted_template` | 942113 «AtiehPrint Order Submission» | `#CODE#`, `#PRODUCT#` |
| Order update | staff change status, ask for redesign, quote, note | `notify.customer_template` (+ optional `notify.customer_events`) | 656451 «AtiehPrint Order notification» | `#NAME#`, `#ORDERID#` |
| New order | each new order, to staff | `notify.new_request_template` | 485903 «AtiehPrint New Order Notification» (was awaiting approval on 2026-12-13) | `#NAME#`, `#PHONE#`, `#ORDERID#` |

- The server reads each template's variables from SMS.ir (`GET /v1/templates/{id}`, cached 6 h in `docs.sms_templates`) and fills exactly those from: `CODE`/`ORDERID` (request code), `NAME` (customer first name; full name for staff), `PRODUCT`, `STATUS`, `PHONE`. Values ≤ 25 characters; unknown variables are sent as `-` and logged. Template status codes from the API: 1 awaiting approval, 2 approved, 3 rejected.
- Texts go out after the HTTP reply (`sms_later` + `litespeed_finish_request`); a failed SMS never fails the action.
- **Staff recipients:** chosen per staff member in Admin → Users → «پیامک سفارش تازه» (`POST admin/users/alerts`, admin only). Admin/sales get every order, designers only design orders; plus numbers in `notify.staff_phones` (the owner's number is there); if nobody valid is chosen and no fixed numbers, all admins; max 10.
- There are **two SMS.ir accounts**: the old one (login template 100421) whose key was on the host before 2026-12-13, and the current one that owns the four templates above. The host now uses the current account's key.
- `sms.driver = 'log'` writes codes to the PHP error log instead of sending (local development only).

## 9. Images and speed

- `scripts/images.mjs` (runs as `prebuild`, incremental) makes `name-400.webp`/`name-800.webp` for `public/assets/img`, `-240` for raster client logos (SVG logos get only their size, so the moving rows keep each logo's space before it loads), `hero-press-640/960`, `logo-160/320`, `icon-32/192`, `apple-icon`, and writes `lib/variants.ts` ([width, height, versions]). Needs `sharp` (devDependency); if missing the build continues with the committed list.
- Uploaded images: the PHP server makes the same `-400/-800` WebP versions with GD on upload, and for older uploads when content is saved (`images_backfill`). The site data carries `site.imgs` so pages can build `srcset`; `srcSet()`/`dims()` in `lib/format.ts` read both lists.
- Photo slots: `page.php` fills `<img data-lcp>` on `/product/<id>` (slot 0) and `/products` without filters (slots 0–3) and preloads the first. **The `sizes` strings in `page.php` must match** `CARD_SIZES` in `components/ui.tsx` and the gallery in `components/pages/product.tsx`.
- Lighthouse on the live site (2026-12-13): phone 97–100, desktop 100. Locally (simulated slow 4G, no compression) the main pages are 90–93; about and articles ~86 because their main text comes from the database.

## 10. Building and updating the live site

1. `npm install`, then `npm run build` (makes images first) and `npm run package` → `dist/chap-atieh-site.zip` (contents of `public_html`; never contains `api/config.php`).
2. Upload into `public_html` and extract, overwriting. Keep `api/config.php`, `uploads/`, `.user.ini`, `php.ini`, `.well-known/`. Stale `_next` chunks are harmless.
3. Open the setup check page; then check `/`, `/products`, a product, login.

**Host facts:** ask the owner for the cPanel user name, or read it with UAPI `Variables/get_user_information` once you have a token; files live under its home folder. cPanel's own port 2083 refuses connections from outside Iran; the cPanel API works through `https://cpanel.atiehprint.com/execute/<Module>/<func>` (UAPI) and `/json-api/cpanel?cpanel_jsonapi_user=<user>&cpanel_jsonapi_apiversion=2&cpanel_jsonapi_module=Fileman&cpanel_jsonapi_func=fileop&op=…` (API2) with header `Authorization: cpanel <user>:<token>` (store the token as a network secret, never in the repo or chat). Lessons: API2 `fileop` needs **absolute paths** (relative ones land in the wrong folder), `killdir` is not available (use `unlink`, which moves to trash). Edit `config.php` with a script that changes only the needed lines and never prints the file. The live update of 2026-12-13 left a backup in `~/site-backup-20261213` (old frontend + previous `api` incl. `config.php`).

## 11. Tests

See `tests/README.md`: local Apache on `127.0.0.1:8780` serving `dist/site`, database `atieh_test`, mock SMS.ir on `127.0.0.1:8799`. Order: `api-test` (47), `data-test` (270), `e2e` (126), `smoke`, `perf-test` (30), `alerts-ui` (22). If a check fails oddly after a rebuild while Apache was already running, restart it (`apachectl stop; apachectl start`) and run again. `data-test`/`api-test` wipe the test database. Run all after any change; add checks for new behaviour.

## 12. Secrets (locations only — never write values anywhere in this repo)

| Secret | Where it lives |
|---|---|
| SMS.ir API key (current account) | host `api/config.php` → `sms.api_key`; also a network secret for `api.sms.ir` in the owner's Claude environment |
| SMS.ir API key (old account) | was in the host config before 2026-12-13; still in the backup folder's `config.php` |
| Database name, user, password | host `api/config.php` → `db` (database created in cPanel) |
| `setup_key` | host `api/config.php`; opens the check page |
| App secret | database table `meta`, key `secret` (back up with the database; changing it signs everyone out) |
| Staff phone list | host `api/config.php` → `staff`, `notify.staff_phones` (admin access comes from owning these SIMs) |
| cPanel password / API tokens | owner; tokens in cPanel → Security → Manage API Tokens; a deploy token may exist as a network secret for `cpanel.atiehprint.com` |
| Limoo client area, SMS.ir panels, GitHub | owner's accounts |

## 13. Open items as of 2026-12-13

- The fix for the admin-page request loop is committed; check that the live site has it (compare `_next` chunk names in `/admin/products` with a fresh build) and upload the package if not.
- Staff template 485903 needed SMS.ir approval; the check page shows its status.
- `http://` does not redirect to `https://` (Phase 2 draft). Bale/Eitaa links on the contact page use a phone number (`ble.ir/0910…`, `eitaa.com/0910…`) and were not verified to open a chat.
- The owner was advised to rotate the SMS.ir key; when it changes, update `config.php` on the host and the environment secret together.
