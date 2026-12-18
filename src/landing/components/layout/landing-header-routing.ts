import { routes } from "../../lib/routes.ts";

export function isProductsPath(pathname: string) {
  return pathname === routes.categories || pathname.startsWith(`${routes.categories}/`);
}

export function categorySlugFromPathname(pathname: string, query?: URLSearchParams) {
  const path = pathname.replace(/\/$/, "");
  if (path === "/danh-muc/chi-tiet") return query?.get("slug") ?? null;
  if (path === "/danh-muc/san-pham") return query?.get("category") ?? null;
  if (!isProductsPath(pathname)) return null;
  return pathname.split("/").filter(Boolean)[1] ?? null;
}
