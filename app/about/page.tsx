import type { Metadata } from "next";
import { AboutPage } from "@/components/pages/info";

export const metadata: Metadata = { title: "درباره ما" };
export default function Page() { return <AboutPage />; }
