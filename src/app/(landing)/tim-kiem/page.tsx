import type { Metadata } from "next";
import { Suspense } from "react";
import { routes } from "@/landing/lib/routes";
import SearchLoading from "./loading";
import { SearchRuntime } from "./search-runtime";

export const metadata: Metadata = {
  title: "Tìm kiếm sản phẩm | Minh Sâm Bakery",
  description: "Khám phá và lọc các dòng bánh Minh Sâm theo tên, danh mục và khoảng giá.",
  robots: { index: false, follow: true },
  alternates: { canonical: routes.search },
};

export default function SearchPage() {
  return <Suspense fallback={<SearchLoading />}><SearchRuntime /></Suspense>;
}
