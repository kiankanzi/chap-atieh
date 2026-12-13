import { HomePage } from "@/components/pages/home";

export default function Page() {
  return (
    <>
      <link rel="preload" as="image" imageSrcSet="/assets/img/hero-press-640.webp 640w, /assets/img/hero-press-960.webp 960w, /assets/img/hero-press-1440.webp 1440w" imageSizes="(max-width: 760px) 100vw, 90vw" fetchPriority="high" />
      <HomePage />
    </>
  );
}
