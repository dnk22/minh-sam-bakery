import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Danh mục sản phẩm | Minh Sâm Bakery",
  description: "Khám phá các dòng bánh Minh Sâm.",
};

export default function ContentLayout({ children }: { children: ReactNode }) {
  return children;
}
