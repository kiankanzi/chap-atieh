"use client";
import Link from "@/components/Link";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/ui";
export function NotFoundPage() {
  return <PageHead title="این صفحه پیدا نشد" lead="نشانی را بررسی کنید یا از منو به بخش دلخواه بروید." crumbs={[["خانه", "/"], ["۴۰۴"]]}
    side={<Link className="btn btn--sand" href="/">بازگشت به خانه<Icon n="go" cls="ic--go" /></Link>} />;
}
