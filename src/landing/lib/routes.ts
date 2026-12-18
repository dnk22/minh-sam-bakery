import { buildStaticContentRoute } from "../../shared/routing/static-content-routes.ts";

export const routes = {
  home: "/",
  homeHero: "/#trang-chu",
  categories: "/danh-muc",
  search: "/tim-kiem",
  cart: "/don-hang",
  checkout: "/thanh-toan",
  journal: "/tin-tuc",
  about: "/ve-minh-sam",
  category: (slug: string, query?: URLSearchParams) => buildStaticContentRoute("category", slug, { query }),
  product: (category: string, slug: string) => buildStaticContentRoute("product", slug, { category }),
  article: (slug: string) => buildStaticContentRoute("article", slug),
} as const;
