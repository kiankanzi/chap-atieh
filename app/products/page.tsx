import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductsPage, ProductsSkeleton } from "@/components/pages/products";

export const metadata: Metadata = { title: "محصولات" };
export default function Page() { return <Suspense fallback={<ProductsSkeleton />}><ProductsPage /></Suspense>; }
