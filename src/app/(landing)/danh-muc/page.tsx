"use client";

import { RuntimeContent, RuntimeRedirect } from "@/landing/components/runtime/content-runtime";
import { CatalogLoading } from "@/landing/features/catalog/catalog-loading";
import { getCatalogCategories } from "@/landing/features/catalog/repository";
import { routes } from "@/landing/lib/routes";

export default function CategoriesIndexRoute() {
  return <RuntimeContent resource={["landing", "categories"]} load={getCatalogCategories} loading={<CatalogLoading />} unavailable="Chưa thể tải danh mục">
    {categories => categories[0]
      ? <RuntimeRedirect href={routes.category(categories[0].slug)} />
      : <EmptyCategories />}
  </RuntimeContent>;
}

function EmptyCategories() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-surface px-margin pt-[var(--landing-header-height)]">
      <div className="max-w-lg rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-md">
        <h1 className="font-headline-md text-headline-md text-primary">Chưa có danh mục sản phẩm</h1>
        <p className="mt-space-sm font-body-md text-body-md text-on-surface-variant">Minh Sâm đang cập nhật các dòng bánh. Vui lòng quay lại sau.</p>
      </div>
    </main>
  );
}
