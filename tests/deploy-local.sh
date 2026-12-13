#!/bin/sh
# چاپ آتیه — پس از هر «npm run package»: تنظیمات آزمایشی را در سایت ساخته‌شده می‌گذارد و پوشه‌های نوشتنی را آماده می‌کند.
# فقط برای Apache محلی آزمون‌ها (tests/README.md). هرگز روی هاست واقعی اجرا نکنید.
set -e
R=$(cd "$(dirname "$0")/.." && pwd)
cp "$R/tests/config.test.php" "$R/dist/site/api/config.php"
mkdir -p "$R/dist/site/uploads" /var/tmp/atieh-storage
if id www-data >/dev/null 2>&1; then chown www-data "$R/dist/site/uploads" /var/tmp/atieh-storage; else chmod 777 "$R/dist/site/uploads" /var/tmp/atieh-storage; fi
echo "test config in place: $R/dist/site/api/config.php"
