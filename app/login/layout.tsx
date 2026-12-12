import type { Metadata } from "next";
import type { ReactNode } from "react";

/* بخش خصوصی: موتورهای جستجو آن را فهرست نکنند */
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) { return children; }
