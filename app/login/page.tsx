import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginPage } from "@/components/pages/login";

export const metadata: Metadata = { title: "ورود" };
export default function Page() { return <Suspense><LoginPage /></Suspense>; }
