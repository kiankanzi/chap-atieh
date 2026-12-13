/* چاپ آتیه — پیوند داخلی سایت.
   Next.js به‌طور پیش‌فرض هر پیوندی را که روی صفحه دیده شود از پیش دریافت می‌کند؛ در این سایت یعنی ده‌ها درخواست به
   api/page.php در همان لحظه باز شدن صفحه. این‌جا صفحه مقصد فقط وقتی از پیش دریافت می‌شود که نشانگر روی پیوند برود
   یا انگشت آن را لمس کند؛ رفتن به صفحه همان‌قدر سریع می‌ماند و بار اول صفحه سبک‌تر است.
   برای رفتار پیش‌فرض Next.js، prefetch را صریح بدهید. */
"use client";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

export default function Link({ prefetch, onMouseEnter, onTouchStart, ...rest }: ComponentProps<typeof NextLink>) {
  const router = useRouter();
  if (prefetch !== undefined) return <NextLink prefetch={prefetch} onMouseEnter={onMouseEnter} onTouchStart={onTouchStart} {...rest} />;
  const warm = () => { if (typeof rest.href === "string" && rest.href.startsWith("/")) router.prefetch(rest.href); };
  return (
    <NextLink {...rest} prefetch={false}
      onMouseEnter={(e) => { warm(); onMouseEnter?.(e); }}
      onTouchStart={(e) => { warm(); onTouchStart?.(e); }} />
  );
}
