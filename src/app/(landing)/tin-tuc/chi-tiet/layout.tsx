import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Minh Sâm Journal | Minh Sâm Bakery",
  description: "Bài viết về nghề bánh và văn hóa ẩm thực Minh Sâm.",
};

export default function ContentLayout({ children }: { children: ReactNode }) {
  return children;
}
