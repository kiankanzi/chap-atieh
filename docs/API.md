# Chap Atieh — API reference

Everything the website needs from the PHP server. The frontend's own client is [`lib/api.ts`](../lib/api.ts) (calls and uploads) with [`lib/site.tsx`](../lib/site.tsx) (site data in the browser); when this document and the server code in `api/` disagree, the code is right.

- [Basics](#basics)
- [Errors](#errors)
- [Data shapes](#data-shapes)
- [Site content](#site-content)
- [Login and account](#login-and-account)
- [Customer: requests, notices](#customer-requests-and-notices)
- [File upload and download](#file-upload-and-download)
- [Staff: requests](#staff-requests)
- [Staff: users](#staff-users)
- [Staff: products, filters, articles, samples, content](#staff-site-content)
- [Roles and permissions](#roles-and-permissions)
- [What the API does not do](#what-the-api-does-not-do)
- [Pages and addresses](#pages-and-addresses)

## Basics

**One entry point.** Every call goes to `/api/index.php?r=<route>`, on the same domain as the site. Extra query parameters are added with `&`, for example `/api/index.php?r=request&id=1001`.

**Data that arrives with the page.** Pages are served by `api/page.php` (see [Pages](#pages-and-addresses)). It puts the same data that `GET site` returns into each page, so the first screen needs no request:

```html
<script id="atieh-data" type="application/json">{ "site": { … }, "meta": { … }, "me": { … } | null }</script>
```

`lib/site.tsx` reads it once; if it is missing (for example under `npm run dev`), it calls `GET site` instead.

**Reading (GET).** No special headers. Send cookies (`credentials: "same-origin"`).

**Changing (POST).** JSON body, and two headers:

```
Content-Type: application/json
X-Requested-With: atieh
```

Without `X-Requested-With: atieh` every POST is refused with `403 origin`. POSTs from another domain are refused too. Send `{}` when a POST has nothing to say (logout).

**Session.** After login the server sets a cookie named `atieh_sid` (HttpOnly, SameSite=Lax, Secure on HTTPS, 30 days). The browser sends it by itself. JavaScript cannot read it and does not need to. There is no token to store. Do not keep users, requests or roles in `localStorage`; ask the server.

**Replies.** Always JSON, always with `ok`:

```json
{ "ok": true, "...": "..." }
{ "ok": false, "error": "invalid", "message": "متن فارسی برای نمایش به کاربر", "field": "qty" }
```

`message` is written in Persian for the end user; show it as it is. `field`, when present, names the form field the message belongs to.

**Conventions.**

| Thing | Rule |
|---|---|
| Request, user and notice ids | Numbers (`1001`). Product, article, filter and file ids are strings. |
| Request code | `"AT-" + id`, e.g. `AT-1001`. This is what customers and staff quote on the phone. |
| Dates and times | ISO 8601 in UTC: `2026-12-12T13:48:56Z`. Convert to the Jalali calendar for display. |
| Jalali dates typed by the user (birth date, delivery date) | Text `YYYY/MM/DD` with Latin digits: `1368/07/12`. |
| Digits | The server accepts Persian or Latin digits in phone numbers, codes and numbers, and always answers with Latin digits. Show Persian digits. |
| Money | Whole tomans, as a number. |
| Text | The server trims text, strips control characters and cuts it to a maximum length. It never returns HTML; always escape before putting text in the page. |
| Caching | Replies are `no-store`. |
| Size limits | JSON bodies: 200 KB (2 MB for `admin/...`). Files go through the upload routes. |

## Errors

The HTTP status matches the kind of error; `error` is a short code you can branch on.

| Status | `error` | Meaning |
|---|---|---|
| 400 | `phone`, `code`, `nocode`, `expired`, `profile`, `chunk`, `image` | The input is wrong; `message` says what. |
| 401 | `auth` | Not signed in, or the session has ended. Send the user to the login page. |
| 403 | `forbidden` | Signed in, but this role may not do this. |
| 403 | `profile` | The account's details are not complete yet (needed before the first request). |
| 403 | `origin` | Missing `X-Requested-With: atieh`, or the POST came from another site. |
| 404 | `notfound`, `route` | No such request, file, user, product… or it is not visible to this user. |
| 405 | `method` | GET used where POST is needed, or the reverse. |
| 409 | `state`, `same`, `offset`, `incomplete`, `exists`, `self`, `locked` | The action does not fit the current state (see each route). |
| 413 | `size` | Body or file too large. |
| 415 | `type` | File type not accepted. |
| 422 | `invalid`, `size` | A field failed validation. `field` names it when it can. |
| 429 | `wait`, `limit`, `locked` | Too many tries. `wait` carries the seconds left. |
| 502 | `sms` | The SMS provider failed. |
| 503 / 507 | `setup`, `busy` | Server not configured, or temporarily unable. |
| 500 | `server` | Unexpected error. |

Also handle the two cases that never reach the server: no network, and a reply that is not JSON (a host error page). `lib/api.ts` turns them into `{ ok: false, error: "network" | "server", message }`.

## Data shapes

### User

```json
{
  "id": 70, "phone": "09121112233",
  "first": "رضا", "last": "موسوی", "gender": "مرد", "dob": "1368/07/12",
  "email": "", "company": "", "city": "", "address": "",
  "role": "customer", "roleLocked": false, "profileDone": true,
  "createdAt": "2026-12-12T13:50:17Z", "lastLoginAt": "2026-12-12T13:50:17Z"
}
```

- `gender` is one of `زن`, `مرد`, `ترجیح می‌دهم نگویم`, or empty if the user did not give it. `dob` may also be empty.
- `roleLocked: true` means the role is fixed in the server's settings file and cannot be changed from the admin panel.
- `profileDone: false` means the user has signed in but not yet filled in the account form.

**Me** (the signed-in user) is a User plus:

```json
{ "caps": ["requests", "users"], "logins": ["2026-12-12T13:50:17Z", "..."] }
```

`caps` is the list of permissions; use it to decide what to show. `logins` holds the last 8 sign-ins.

### Product

```json
{
  "id": "packaging", "active": true,
  "name": "جعبه و بسته‌بندی", "summary": "…", "about": "paragraphs separated by line breaks",
  "images": ["assets/img/packaging.png"],
  "min": 500,
  "specs": [{ "k": "جنس کاغذ", "v": "ایندربرد" }],
  "filters": { "cat": ["c2"], "time": ["t3"] },
  "price": { "mode": "none", "from": "", "to": "", "note": "" },
  "notice": { "on": false, "title": "", "text": "" },
  "design": { "on": true },
  "form": [ { "…field…" } ]
}
```

- `price.mode`: `none` (no price shown; the customer only sends a request), `fixed` (`from` is the price) or `range` (`from`, and optionally `to`).
- `notice`: a message board shown above the request form when `on` is true.
- `design.on`: whether the form offers "I need design or redesign".
- `filters`: for each filter group id, the option ids this product belongs to.
- `images`: paths relative to the site root. The first one is the card image. A product may have none.

### Form field

```json
{
  "id": "qty", "type": "number", "label": "تیراژ (تعداد)",
  "required": true, "half": true, "help": "", "placeholder": "", "options": [],
  "dims": ["طول", "عرض"], "unit": "سانتی‌متر"
}
```

`half` is a layout hint (two fields side by side on wide screens). `options` is used by `select`, `radio` and `checks`. `dims` and `unit` exist only on `size2` and `size3`.

| `type` | Control | Value to send in `answers` |
|---|---|---|
| `text` | One line | String (up to 500 characters) |
| `textarea` | Several lines | String (up to 5000) |
| `number` | Number | Number, or `""` if empty |
| `select` | Drop-down, one choice | One of `options`, or `""` |
| `radio` | One choice | One of `options`, or `""` |
| `checks` | Several choices | Array of `options` |
| `check` | Single tick box | `true` / `false` (a required one must be `true`) |
| `date` | Jalali date | `"1405/11/20"`, or `""` |
| `file` | Files | Array of uploaded file ids (up to 10) |
| `size2` | Two numbers | `[21, 29.7]`, or `""` |
| `size3` | Three numbers | `[30, 20, 10]`, or `""` (every number above zero) |

### Filter group

```json
{ "id": "cat", "name": "دسته‌بندی", "options": [{ "id": "c0", "label": "تبلیغاتی و بازاریابی", "desc": "…" }] }
```

The **first** group is the category: it is shown as large tiles and is single-choice. Other groups are multi-choice chips. `desc` is the explanation shown in the guide under the product list.

### Other content

```json
// article
{ "id": "offset-vs-digital", "published": true, "date": "2026-12-04T13:22:30Z", "title": "…", "tag": "راهنمای چاپ",
  "img": "assets/img/hero-press.webp", "mins": 6, "excerpt": "…", "body": "…" }
// sample work
{ "id": "s1", "title": "جعبه تبلیغاتی", "tag": "بسته‌بندی", "img": "assets/img/packaging.png", "featured": true }
// FAQ
{ "id": "q1", "q": "…", "a": "…" }
// expert (shown on Contact and About)
{ "id": "e1", "name": "…", "role": "…", "scope": "…", "phone": "+9821…", "whatsapp": "98910…" }
// client logo
{ "id": "k1", "name": "…", "logo": "assets/clients/x.png", "h": 1.4 }
```

- Article `body` is plain text with three rules: a line starting with `## ` is a heading, a line starting with `- ` is a list item, every other line is a paragraph.
- Sample `featured` means "show in the home page mosaic" (first 9).
- Client `h` is a relative height used to balance wide and square logos (1 = normal).
- An expert's `whatsapp` holds the number used for their **Telegram** link (`https://t.me/+<number>`). The field keeps its old name so existing data stays valid.

### Settings

```json
{
  "contact": { "phone": "۰۲۱-۳۶۰۵۸۷۲۸", "tel": "+982136058728", "whatsapp": "989101876181", "email": "…",
               "address": "…", "workshop": "…", "hours": "one line per row",
               "instagram": "https://…", "telegram": "https://…", "bale": "", "eitaa": "" },
  "about": { "title": "…", "body": "…" },
  "featuredProducts": ["packaging", "catalog"]
}
```

- `contact.whatsapp` is likewise the number for the site's Telegram button (`https://t.me/+<number>`), digits only with the country code. `contact.telegram` is the link to the Telegram channel or page shown among the social icons.

`phone` is the display form, `tel` is what goes in `tel:` links. `featuredProducts` is the ordered list for the home page (at most 9). `steps`, when present, holds 7 descriptions for the seven order steps on the home page; an empty one means the built-in text in `lib/static.ts`.

### Request

Short form (in lists):

```json
{
  "id": 1001, "code": "AT-1001", "userId": 66,
  "productId": "business-card", "productName": "کارت ویزیت",
  "status": "reviewing",
  "design": { "wanted": false },
  "quote": { "amount": 18500000, "days": 9, "note": "با سلفون", "at": "2026-12-12T13:48:58Z" },
  "createdAt": "2026-12-12T13:48:56Z", "updatedAt": "2026-12-12T13:48:58Z",
  "customer": { "id": 66, "phone": "0935…", "first": "رضا", "last": "موسوی", "company": "…", "role": "customer" }
}
```

`quote` is `null` until staff enter one. `customer` is present only in staff routes.

Full form adds:

```json
{
  "design": { "wanted": true, "note": "…", "files": [{ "id": "…", "name": "logo.ai", "size": 40000 }] },
  "answers": [
    { "id": "qty", "label": "تیراژ", "type": "number", "value": 1000 },
    { "id": "f60…", "label": "ابعاد", "type": "size3", "dims": ["عرض", "ارتفاع", "عمق"], "unit": "میلی‌متر", "value": [12.5, 8, 3] },
    { "id": "file", "label": "فایل طرح", "type": "file", "value": [{ "id": "ca48…", "name": "طرح نهایی.pdf", "size": 5244114 }] }
  ],
  "timeline": [
    { "at": "…", "type": "created",  "by": { "id": 66, "role": "customer", "name": "رضا موسوی" } },
    { "at": "…", "type": "status",   "by": { "id": 63, "role": "sales", "name": "…" }, "status": "reviewing", "text": "…" },
    { "at": "…", "type": "quote",    "by": { "…" }, "text": "مبلغ ۱۸٬۵۰۰٬۰۰۰ تومان، تحویل ۹ روز کاری" },
    { "at": "…", "type": "note",     "by": { "…" }, "text": "…" },
    { "at": "…", "type": "revision", "by": { "…" }, "status": "revision", "text": "حاشیه برش ندارد" },
    { "at": "…", "type": "resubmit", "by": { "…" }, "status": "reviewing", "files": [{ "id": "…", "name": "fixed.pdf", "size": 40000 }] },
    { "at": "…", "type": "cancel",   "by": { "…" }, "status": "cancelled" }
  ]
}
```

`answers` keeps a copy of each field's label, type, dimensions and unit as they were when the request was sent, so old requests still read correctly after the product form changes. Draw the request from `answers`, not from the product's current form. In the timeline, `status`, `text` and `files` appear only when they apply.

### Statuses

Seven, fixed. Labels come from `meta.statuses`.

| id | Label | Notes |
|---|---|---|
| `pending` | در انتظار بررسی | New. The customer may still cancel. |
| `reviewing` | در حال بررسی | |
| `revision` | نیاز به بازطراحی | Waiting for a corrected file from the customer. |
| `approved` | تأیید شده | |
| `printing` | در حال چاپ | |
| `delivered` | تحویل شده | Closed. |
| `cancelled` | لغو شده | Closed. |

The usual path is `pending → reviewing → approved → printing → delivered`; `revision` is a side step from reviewing. Staff may set any status at any time.

### Notice

```json
{ "id": 35, "requestId": 1001, "text": "پیش‌فاکتور درخواست AT-1001 ثبت شد.", "at": "2026-12-12T13:48:58Z", "read": false }
```

Created by the server whenever staff change a status, enter a quote, ask for a redesign or write a note.

## Site content

### `GET site`

Everyone. Call it once when the page opens.

```json
{
  "ok": true,
  "site": { "settings": {}, "filters": [], "products": [], "samples": [], "articles": [], "faqs": [], "experts": [], "clients": [], "imgs": {} },
  "meta": {
    "statuses": [{ "id": "pending", "label": "در انتظار بررسی" }],
    "roles": [{ "id": "admin", "label": "مدیر کل", "caps": ["requests", "…"] }],
    "fieldTypes": ["text", "textarea", "number", "select", "radio", "checks", "check", "date", "file", "size2", "size3"],
    "otpDigits": 5,
    "upload": { "maxBytes": 209715200, "chunkBytes": 2097152, "types": ["pdf", "tif", "…"], "maxFilesPerField": 10, "imageMaxBytes": 5242880 }
  },
  "me": null
}
```

- `me` is the signed-in user (Me shape) or `null`. This is how the page learns who is signed in after a reload.
- Visitors and customers get only active products and published articles. Staff with the `products` permission also get hidden products (`active: false`); staff with `articles` also get drafts (`published: false`). So call `site` again after a staff member signs in or out.
- `meta.upload` holds the limits to check in the browser before uploading. `chunkBytes` depends on the host; never assume a value.
- `site.imgs` lists the images uploaded from the admin panel (`uploads/…`) that the content uses: `{ "uploads/3f9c….webp": [width, height, [400, 800]] }`. The last item lists the smaller WebP versions the server made next to the file (`uploads/3f9c…-400.webp` …); use them in `srcset`, and width and height to keep the image's space while it loads. Images in `assets/` carry the same information in `lib/variants.ts`.

## Login and account

### `POST auth/request`

Body `{ "phone": "09121112233" }`. Sends a code by SMS.

Reply `{ "ok": true, "wait": 60, "ttl": 120, "digits": 5 }`: seconds until a new code may be asked for, seconds the code is valid, and the number of digits.

Errors: `phone` (not an Iranian mobile number), `wait` (a code was sent moments ago; the reply carries `wait` and `digits` — show the code step anyway, the earlier code still works), `limit`, `sms`, `setup`, `busy`.

### `POST auth/verify`

Body `{ "phone": "09121112233", "code": "12345" }`. Reply `{ "ok": true, "user": Me }` and the session cookie.

Errors: `code` (wrong; the reply carries `left`, the tries remaining), `nocode`, `expired`, `locked` (five wrong tries; ask for a new code).

A phone number that has never been seen becomes a new customer with `profileDone: false`. Show the account form next.

### `GET auth/me`

`{ "ok": true, "user": Me | null }`. Rarely needed; `site` already returns `me`.

### `POST auth/profile`

Signed-in users. Body:

```json
{ "first": "رضا", "last": "موسوی", "gender": "مرد", "dob": "1368/07/12", "email": "", "company": "", "city": "", "address": "" }
```

`first` and `last` are required. `gender` (one of the three values) and `dob` (Jalali `YYYY/MM/DD`) are optional, but are checked when given; `email`, when given, must be a valid address. Reply `{ "ok": true, "user": Me }` with `profileDone: true`. A validation problem comes back as `400 profile` with the message to show. Used both for the first-time form and for later edits. The phone number cannot be changed.

### `POST auth/logout`

Body `{}`. Ends the session on the server. Reply `{ "ok": true }`.

## Customer: requests and notices

All need a signed-in user.

### `POST requests/create`

```json
{
  "productId": "business-card",
  "answers": { "qty": 1000, "size": "۹ × ۵", "finish": ["طلاکوب"], "file": ["ca484cee5e2ca32580604a9eba7b1fc7"] },
  "design": { "wanted": true, "note": "لوگو داریم…", "files": ["9c9a44162b0427ed46f4e569831fb462"] }
}
```

- `answers` is keyed by field id. One product per request.
- Upload the files first (next section) and send their ids.
- `design` is ignored unless the product has `design.on`. When `wanted` is true, `note` is required.

Reply `{ "ok": true, "request": Request (full) }`. After the reply, staff in `notify.staff_phones` and the customer get their text messages if those templates are set (see [Actions on a request](#actions-on-a-request)).

Errors: `auth`; `profile` (complete the account first); `notfound` (the product was removed or hidden); `invalid` with `field` set to the form field id (or `d-note` for the design note); `limit` (30 requests a day by default).

### `GET my`

`{ "ok": true, "requests": [Request (full)], "notices": [Notice] }` — everything the customer panel shows: the user's own requests, newest first (the latest 300), and their notices (the latest 100).

### `GET request&id=1001`

`{ "ok": true, "request": Request (full) }`. Works for the owner, and for staff who are allowed to see that request. Otherwise `notfound`.

### `POST requests/resubmit`

Body `{ "id": 1001, "files": ["<file id>"] }`. Only while the status is `revision`. Attaches the corrected files and moves the request to `reviewing`. Reply `{ "ok": true, "request": … }`. Errors: `state`, `invalid` (no file).

### `POST requests/cancel`

Body `{ "id": 1001 }`. Only while the status is `pending`. Reply `{ "ok": true, "request": … }`. Error: `state`.

### `POST notices/read`

Body `{ "id": 35 }` or `{ "all": true }`. Reply `{ "ok": true }`.

To order again, read an old request's `answers`, pre-fill the product form with them and call `requests/create`. File ids from the customer's earlier requests can be sent again; the file is not uploaded twice.

## File upload and download

Customer files (print-ready artwork) are often large, and shared hosts limit the size of a single upload. So a file is sent in pieces.

1. **`POST files/start`** — body `{ "name": "catalog.pdf", "size": 52441140 }`.
   Reply `{ "ok": true, "file": { "id": "…32 hex…", "name": "catalog.pdf", "size": 52441140 }, "chunkBytes": 2097152, "received": 0 }`.
   Errors: `type` (extension not in `meta.upload.types`), `size` (empty, or above `meta.upload.maxBytes`), `limit` (daily allowance), `busy`.

2. **`POST files/chunk&id=<id>&offset=<bytes already sent>`** — `multipart/form-data` with one part named `chunk` holding the next piece (at most `chunkBytes`). Keep the `X-Requested-With: atieh` header; do **not** set `Content-Type` yourself (the browser adds the boundary).
   Reply `{ "ok": true, "received": 4194304 }`.
   Pieces must arrive in order. If `offset` is not what the server has, it answers `409 offset` with `received`: continue from that number. This is also how to resume after a lost connection.

3. **`POST files/finish`** — body `{ "id": "…" }`. Reply `{ "ok": true, "file": { "id", "name", "size" } }`. Error `incomplete` (with `received`) if bytes are missing.

4. Put the file id in `requests/create` or `requests/resubmit`.

A complete version, with retry:

```js
async function uploadFile(file, onProgress) {
  const api = "/api/index.php", head = { "X-Requested-With": "atieh" };
  const post = (route, body) => fetch(api + "?r=" + route, {
    method: "POST", credentials: "same-origin",
    headers: body instanceof FormData ? head : { ...head, "Content-Type": "application/json" },
    body: body instanceof FormData ? body : JSON.stringify(body),
  }).then((r) => r.json()).catch(() => ({ ok: false, error: "network", message: "اتصال به سرور برقرار نشد." }));

  const start = await post("files/start", { name: file.name, size: file.size });
  if (!start.ok) return start;

  let sent = 0, tries = 0;
  while (sent < file.size) {
    const form = new FormData();
    form.append("chunk", file.slice(sent, sent + start.chunkBytes), "chunk");
    const r = await post(`files/chunk&id=${start.file.id}&offset=${sent}`, form);
    if (r.ok) { sent = r.received; tries = 0; onProgress?.(sent / file.size); continue; }
    if (r.error === "offset" && typeof r.received === "number") { sent = r.received; continue; }
    if (r.error === "network" && ++tries <= 3) { await new Promise((d) => setTimeout(d, 1500 * tries)); continue; }
    return r;
  }
  return post("files/finish", { id: start.file.id });   // → { ok, file: { id, name, size } }
}
```

Notes:

- Files are private. They are stored outside the public folders under random names and can only be fetched through `files/get`.
- **`GET files/get&id=<id>`** returns the file as a download (`Content-Disposition: attachment`). Allowed for the owner, and for staff who can see a request the file belongs to. A plain link works: `<a href="api/index.php?r=files/get&id=…" download>`.
- **`POST files/delete`** — body `{ "id" }`. Removes an uploaded file that has not been attached to a request yet. Optional; unattached files are removed automatically after two days.
- Check type, size and count in the browser first (from `meta.upload`) so the user hears about a problem before waiting for an upload.

### Site images (staff)

**`POST admin/images/upload`** — `multipart/form-data` with one part named `image` (JPG, PNG, WebP or GIF, at most `meta.upload.imageMaxBytes`). Needs one of the permissions `products`, `articles`, `samples`, `content`. Reply `{ "ok": true, "url": "uploads/3f9c2a….webp" }`. Store that path in a product's `images`, an article's `img`, a sample's `img` or a client's `logo`. If PHP has GD with WebP (the setup check page says so), the server also saves 400 and 800 px WebP versions next to the file, for images wider than that. Saving content makes the versions for older uploads that do not have them yet.

Image fields accept only paths that start with `assets/` or `uploads/`. Anything else (an outside URL, a `data:` URL) is dropped. The reference site shrinks pictures in the browser to 1600 px before uploading.

## Staff: requests

Permissions: `requests` (sees every request) or `requests.design` (the designer: sees only requests that asked for design or were sent back for redesign).

### `GET admin/summary`

For the dashboard. `{ "ok": true, "counts": { "pending": 1, "reviewing": 0, "…": 0 }, "recent": [Request (short) × 5], "customers": 42 }`. `counts` and `recent` are present for staff who handle requests; `customers` for staff with the `users` permission.

### `GET admin/requests`

Query: `status` (optional status id), `q` (optional search in request code, product name, customer name, phone or company), `limit` (default 200, at most 500), `offset`.

`{ "ok": true, "requests": [Request (short)], "total": 137, "counts": { … } }` — newest change first. `total` counts the rows that match; `counts` is per status for everything this user may see (for the filter chips).

### Actions on a request

Each replies `{ "ok": true, "request": Request (full) }`, adds a line to the timeline and creates a notice for the customer.

| Route | Body | Who | Errors |
|---|---|---|---|
| `POST requests/status` | `{ "id", "status", "text" }` | `requests` | `same` (status unchanged and no text); `invalid` (a move to `revision` needs `text`) |
| `POST requests/quote` | `{ "id", "amount", "days", "note" }` | `requests` | `invalid` (`amount` must be above zero). `days` and `note` are optional. |
| `POST requests/revision` | `{ "id", "text" }` | `requests` or `requests.design` | `state` (closed request); `invalid` (empty text) |
| `POST requests/note` | `{ "id", "text" }` | `requests` or `requests.design` | `invalid` (empty text) |

The quote is information only: the customer sees it and cannot accept or reject it on the site. Notes go one way, from staff to customer. `text` on a status change is an optional explanation for the customer.

**Text messages.** Four SMS.ir «ارسال سریع» templates, each off until its id is set in `config.php`: the login code (`sms.template_id`), order received for the customer (`notify.submitted_template`, sent by `requests/create`), order update for the customer (`notify.customer_template`, sent by the actions above) and new order for staff (`notify.new_request_template`, sent by `requests/create`). Messages go out after the reply has been sent; a failed SMS never fails the action. The server reads each template's variable names from SMS.ir (`GET /v1/templates/{id}`, remembered for six hours in the `docs` table) and fills exactly those: `#CODE#` or `#ORDERID#` (the request code, `AT-1001`), `#NAME#` (the customer's first name; full name in the staff message), `#PRODUCT#`, `#STATUS#` and `#PHONE#` (the customer's mobile). Each value is cut to 25 characters; a variable the site does not know is sent as `-` and named in the server log and on the setup check page. In the order-update message `#STATUS#` is the new status label for `status` (`در حال چاپ` …), `نیاز به بازطراحی` for `revision`, `پیش‌فاکتور ثبت شد` for `quote` and `یادداشت تازه کارشناس` for `note`. A `status` call that keeps the same status and only adds `text` is sent as a note. `notify.customer_events` chooses which of `status`, `revision`, `quote` and `note` send a message (default: all four). The customer's own cancel sends nothing. Who gets the staff message: see `POST admin/users/alerts`.

## Staff: users

Permission `users` (admin and sales). Changing roles needs `users.edit` (admin only).

| Route | Details |
|---|---|
| `GET admin/users` | Query `q`, `role`, `limit` (default 500, at most 1000), `offset`. Reply `{ ok, users: [User + "requests": 3], total, counts: { "admin": 1, "customer": 40, … } }`. |
| `GET admin/user&id=70` | `{ ok, user: User + "requests", requests: [Request (short)] }` — the user's latest 300 requests |
| `POST admin/users/create` | `{ "phone", "first", "last", "role" }`. `role` is used only with `users.edit`; otherwise the user is a customer. Reply `{ ok, user }`. Errors: `invalid` (`field` is `phone` or `first`), `exists` (`field: "phone"`). |
| `POST admin/users/role` | `{ "id", "role" }`. Reply `{ ok, user }`. Errors: `self` (your own role), `locked` (role fixed in the server settings). |
| `POST admin/users/alerts` | Needs `users.edit` (admin only). `{ "id", "newOrder": true \| false }` turns the new-order text message on or off for a staff member. Reply `{ ok, user }` with `user.newOrderSms`. Error `role` (409) when turning it on for someone whose role does not see orders (customers, content managers). `GET admin/user` also returns `newOrderSms`. Recipients of each new order: the chosen staff who can open it (admin and sales: every order; designers: orders that ask for design), plus the numbers in `notify.staff_phones`; if nobody chosen is still staff and there are no fixed numbers, the admins. At most 10 numbers. |

A user created here signs in with the same SMS code flow and completes the rest of the account form themselves.

## Staff: site content

Every route in this section replies with the fresh content — `{ "ok": true, "site": { … } }` (same `site` as `GET site`) — so the page can replace what it holds without a second call. Save routes for new items also return the new `id`.

| Route | Permission | Body |
|---|---|---|
| `POST admin/products/save` | `products` | `{ "product": Product, "featured": true }`. An empty `id` creates a product (the server picks the id). `featured` is optional and adds or removes it from the home page list (a product already on it keeps its place). Error `featured_full` (409) when the home page already has 9 other products; nothing is saved then. |
| `POST admin/products/flags` | `products` | `{ "id", "active": false }` and/or `{ "id", "featured": true }` — the switches in the product table. Same `featured_full` (409) rule. |
| `POST admin/products/delete` | `products` | `{ "id" }`. Requests already sent for it stay. |
| `POST admin/filters/save` | `filters` | `{ "filters": [Filter group] }` — the whole list, in order. Removed groups and options are taken off products automatically. |
| `POST admin/articles/save` | `articles` | `{ "article": Article }`. Empty `id` creates. |
| `POST admin/articles/flags` | `articles` | `{ "id", "published": true }` |
| `POST admin/articles/delete` | `articles` | `{ "id" }` |
| `POST admin/samples/save` | `samples` | `{ "samples": [Sample] }` — the whole list, in order. |
| `POST admin/content/save` | `content` | `{ "key", "value" }`, see below. |

`admin/content/save` keys:

| `key` | `value` |
|---|---|
| `featured` | Array of product ids, in home page order; at most 9 (`invalid`, field `featured`, otherwise) |
| `steps` | Array of 7 descriptions for the seven order steps on the home page (titles are fixed). Each is cut to 220 characters; missing entries become empty, which shows the built-in text. |
| `faqs` | Array of FAQ |
| `about` | `{ "title", "body" }` |
| `contact` | The `contact` object from Settings |
| `experts` | Array of Expert |
| `clients` | Array of Client |

Rules worth knowing when building the editors:

- Ids of new form fields, filter groups, options, samples, FAQs, experts and clients are made up in the browser (letters, digits, `-` and `_`, up to 40 characters). The server keeps them if they are well formed and unique, and replaces them otherwise. Ids of new products and articles always come from the server.
- A product needs a name, and a price above zero unless `price.mode` is `none` (errors: `invalid` with `field` `name` or `price`). It may have up to 12 images, 20 specs and 60 form fields. `select`, `radio` and `checks` fields need at least one option; every field needs a label.
- Half-filled rows are dropped silently in some lists: a spec without a name or value, a filter option without a label, an FAQ without a question or answer, an expert without a name, a client without a logo. Two cases are rejected instead with `invalid`: a filter group without a name, and a sample without a title or picture.
- An article needs a title and a body.
- Social links must start with `http://` or `https://`; anything else is saved as empty. The same goes for an email address that is not valid.
- Limits: 12 filter groups with 40 options each, 200 samples, 100 FAQs, 30 experts, 60 clients.

## Roles and permissions

| Role | Label | Permissions (`caps`) |
|---|---|---|
| `admin` | مدیر کل | `requests`, `products`, `filters`, `users`, `users.edit`, `articles`, `samples`, `content` |
| `sales` | کارشناس فروش | `requests`, `users` |
| `designer` | طراح | `requests.design` |
| `content` | مدیر محتوا | `products`, `filters`, `articles`, `samples`, `content` |
| `customer` | مشتری | none |

- Every signed-in user, staff included, has a customer panel.
- The server checks permissions on every call. Hiding a button is for the user's comfort, not for security.
- Staff phone numbers and their roles can be set in the server's settings file; those roles show as `roleLocked`.

## What the API does not do

So nobody designs for it by accident:

- No online payment, basket or checkout. A request is an enquiry; staff answer with a quote.
- No accepting or rejecting a quote on the site, and no replies from the customer to staff notes.
- No editing a request after it is sent. The customer may cancel while it is `pending`, send corrected files while it is `revision`, or order again.
- No deleting requests or users.
- No passwords, no email login. Login is by SMS code only.
- No live updates. Pages show what the server said when they were opened; reload or revisit to refresh.
- No server-side rendering of page content. Pages are drawn in the browser; `api/page.php` supplies each product's and article's title, description and structured data for search engines.

If the new design needs something that is not here, say so early; adding a route is usually small.

## Pages and addresses

The frontend is a static Next.js export. `npm run package` puts the built pages in `_pages/`; the host never serves that folder directly. `.htaccess` sends every address that is not a real file to `api/page.php`, which:

| Address | What it serves |
|---|---|
| `/`, `/products`, `/faq`, `/panel/notices` … | The matching built page (`_pages/products.html` …) |
| `/product/<id>`, `/articles/<id>`, `/panel/requests/<id>`, `/admin/requests/<id>`, `/admin/products/<id>`, `/admin/users/<id>`, `/admin/articles/<id>` | The page's single template (`_pages/product/_.html` …). The page reads the real id from the address. |
| `….txt` and `…/__next.*.txt` | Next.js navigation data, mapped the same way |
| `/sitemap.xml`, `/robots.txt` | Generated from the database |
| anything else | `_pages/404.html` with status 404 |

For a product or article it also sets `<title>`, the description, `canonical`, Open Graph tags and JSON-LD, and answers 404 when the item does not exist or is hidden.

**Photo slots.** While their content is loading, the product page and the products list show a placeholder with empty photo slots (`<img data-lcp="0">`, `"1"` …). For `/product/<id>` page.php puts the product's first photo in slot 0; for `/products` without `?f=` or `?q=`, the first photo of each of the first four visible products in slots 0 to 3. It adds `srcset` and `sizes` when the smaller versions exist (`name-400.webp`, `name-800.webp`: made at build time for `assets/`, and by the server for uploads), and a `<link rel="preload" as="image">` for the first one. The real page then replaces the placeholder with the same images, so phones see the photos before the scripts finish. The `sizes` values in page.php must match the ones in `components/ui.tsx` (`CARD_SIZES`) and `components/pages/product.tsx`. Every page response is `Cache-Control: no-store`, because it carries the signed-in user. Files under `_next/static/` have unique names and are cached for a year.

To add a page with an id in its address, add the folder to `DYNAMIC_PAGES` in `api/page.php` and to `DYNAMIC` in `next.config.ts`.

## Checking an installation

`api/index.php?r=check&key=<setup key>` prints a plain-text report (PHP version, extensions, database, tables, folders, upload limits, SMS settings). `api/index.php?r=status` answers `{ "ok": true, "live": true, "ready": true }` when the server is configured.
