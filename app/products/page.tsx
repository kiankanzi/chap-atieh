import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductsPage } from "@/components/pages/products";

export const metadata: Metadata = { title: "محصولات" };
export default function Page() { return <Suspense><ProductsPage /></Suspense>; }
