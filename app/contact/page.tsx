import type { Metadata } from "next";
import { ContactPage } from "@/components/pages/info";

export const metadata: Metadata = { title: "تماس با ما" };
export default function Page() { return <ContactPage />; }
