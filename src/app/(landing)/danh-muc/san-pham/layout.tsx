import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Chi tiết sản phẩm | Minh Sâm Bakery",
  description: "Thông tin sản phẩm và quy cách bánh Minh Sâm.",
};

export default function ContentLayout({ children }: { children: ReactNode }) {
  return children;
}
