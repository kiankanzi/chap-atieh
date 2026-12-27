# Tests

Automated checks for the whole site: the PHP server, the content it stores, the pages in a real browser, speed rules and the admin panel. They run against a **local copy** of the host setup (Apache + PHP + MariaDB) and a **mock SMS.ir** server, never against the live site or the live database.

> `data-test.js` and `api-test.js` **wipe the database** they point at. Use only the throw-away `atieh_test` database below.

| File | What it checks | Checks |
|---|---|---|
| `api-test.js` | Login by SMS code, limits, sessions, profile, request guards | 47 |
| `data-test.js` | Content saving and cleaning, the one-time content imports (`api/imports`), image uploads and their smaller versions, requests and staff actions, every SMS (variables, templates, recipients, settings), roles, users, data leaks, PHP warnings | 270 |
| `e2e.js` | The pages in Chromium: browsing, filters, forms, login, request flow, panels, admin | 126 |
| `smoke.js` | Every public page at phone and desktop width: errors, sideways scroll, content | – |
| `perf-test.js` | Speed rules: server-filled photo slots, image versions, icons, no fade on the first screen, hover-only prefetch, layout shift | 30 |
| `alerts-ui.js` | Admin panel: the «پیامک سفارش تازه» switch on staff pages | 22 |
| `mock-smsir.js` | Stand-in for `api.sms.ir` on `127.0.0.1:8799` (`/v1/send/verify`, `/v1/templates/{id}`), rejects sends whose variables do not match the template | – |
| `config.test.php` | Settings for the local site (fake SMS key, test database, test template ids 123456 and 777001–777005) | – |
| `deploy-local.sh` | After `npm run package`: puts `config.test.php` into `dist/site/api/config.php` and prepares writable folders | – |
| `apache-vhost.conf` | Example Apache site on `127.0.0.1:8780` serving `dist/site` | – |

## One-time setup (Linux)

1. Apache with `mod_rewrite`, `mod_headers` and PHP 8.1+ (`pdo_mysql`, `curl`, `mbstring`, `gd` with WebP). Copy `tests/apache-vhost.conf` into `/etc/apache2/sites-enabled/`, replace `/path/to/chap-atieh`, restart Apache.
2. MariaDB or MySQL:
   ```sql
   CREATE DATABASE atieh_test CHARACTER SET utf8mb4;
   CREATE USER 'atieh'@'localhost' IDENTIFIED BY 'local-test-only';
   GRANT ALL ON atieh_test.* TO 'atieh'@'localhost';
   ```
   Tables are created on first use. The tests also call the `mariadb` command line as the current user (root locally) to reset rows.
3. Node 20.9+ and Playwright with Chromium, reachable from these files (for example a global install and `NODE_PATH=$(npm root -g)`). `npm install` in the repository gives `sharp`, which the tests use to make test images.

## Every run

```bash
npm run build && npm run package && sh tests/deploy-local.sh
```

```bash
node tests/mock-smsir.js &
```

```bash
cd tests && node api-test.js && node data-test.js && node e2e.js && node smoke.js && node perf-test.js && node alerts-ui.js
```

Run them in that order: `data-test.js` resets the database and later suites use what it leaves (users, products, requests). Each prints `PASS`/`FAIL` lines and a total; any `FAIL` exits with a non-zero code.

Environment variables: `BASE` (default `http://127.0.0.1:8780`) and `ATIEH_LOG`, the Apache error log the server tests read for PHP warnings (default `/var/log/apache2/atieh-test-error.log`; clear it before a run, old warnings fail the check).

`data-test.js` briefly rewrites `dist/site/api/config.php` to test other SMS settings and puts it back; PHP's code cache needs about two seconds to notice, which the test waits for.
