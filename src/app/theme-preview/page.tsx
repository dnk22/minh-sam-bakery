import type { Metadata } from "next";
import { Suspense } from "react";
import { ThemePreviewRuntime } from "./theme-preview-runtime";

export const metadata: Metadata = {
  title: "Preview theme | Minh Sâm CMS",
  robots: { index: false, follow: false, nocache: true },
};

export default function ThemePreviewPage() {
  return <Suspense fallback={<p role="status">Đang tải bản xem trước…</p>}><ThemePreviewRuntime /></Suspense>;
}
