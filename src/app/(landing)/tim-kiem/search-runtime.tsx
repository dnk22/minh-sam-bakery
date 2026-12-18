"use client";

import { useSearchParams } from "next/navigation";
import { RuntimeContent, RuntimeRedirect, rawSearchParams } from "@/landing/components/runtime/content-runtime";
import { getCatalogCategories } from "@/landing/features/catalog/repository";
import { catalogRedirectPage } from "@/landing/features/catalog/page-policy";
import type { CatalogCategory } from "@/landing/features/catalog/types";
import { getGlobalSearchResults } from "@/landing/features/search/repository";
import { isSearchQueryCanonical, parseSearchQuery, searchFilterRequest, searchQueryToSearchParams } from "@/landing/features/search/query";
import { GlobalSearchPage } from "@/landing/features/search/search-page";
import { routes } from "@/landing/lib/routes";
import SearchLoading from "./loading";

function searchHref(query: ReturnType<typeof parseSearchQuery>) {
  const params = searchQueryToSearchParams(query);
  return routes.search + (params.size ? "?" + params : "");
}

function SearchResults({ raw, categories }: { raw: ReturnType<typeof rawSearchParams>; categories: CatalogCategory[] }) {
  const parsed = parseSearchQuery(raw);
  const query = parsed.category && !categories.some(category => category.slug === parsed.category)
    ? { ...parsed, category: null } : parsed;
  if (!isSearchQueryCanonical(raw, query)) return <RuntimeRedirect href={searchHref(query)} />;
  const filters = searchFilterRequest(query, categories);
  return <RuntimeContent resource={["landing", "search", filters]} load={signal => getGlobalSearchResults(filters, signal)}
    loading={<SearchLoading />} unavailable="Chưa thể tải kết quả tìm kiếm">
    {(results, retry) => {
      const page = catalogRedirectPage(query.page, results.page.pagination);
      return page === null ? <GlobalSearchPage categories={categories} query={query} results={results} onRetry={retry} />
        : <RuntimeRedirect href={searchHref({ ...query, page })} />;
    }}
  </RuntimeContent>;
}

export function SearchRuntime() {
  const raw = rawSearchParams(useSearchParams());
  return <RuntimeContent resource={["landing", "categories"]} load={getCatalogCategories}
    loading={<SearchLoading />} unavailable="Chưa thể mở trang tìm kiếm">
    {categories => <SearchResults categories={categories} raw={raw} />}
  </RuntimeContent>;
}
