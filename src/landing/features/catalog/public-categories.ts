import type { CategoryResponseDto, PaginatedResponse } from "../../../lib/api/types.ts";
import { isCategory, isPaginated, visibleCategories } from "./response-data.ts";

type CategoryPage = PaginatedResponse<CategoryResponseDto>;

export type CategoryPageReader = (
  path: string,
  query: { page: number; limit: number },
  validate: (data: unknown) => data is CategoryPage,
  signal?: AbortSignal,
) => Promise<CategoryPage>;

const path = "/api/v1/public/categories";
const limit = 100;
const maxPages = 20;
const validate = (value: unknown): value is CategoryPage => isPaginated(value, isCategory);

export async function readPublicCategories(readPage: CategoryPageReader, signal?: AbortSignal) {
  const first = await readPage(path, { page: 1, limit }, validate, signal);
  const { totalPages, total } = first.pagination;
  if (totalPages > maxPages) throw new Error(`Catalog exceeds the safe aggregation limit of ${maxPages * limit} records`);
  if (first.pagination.page !== 1) throw new Error("Backend returned an unexpected first category page");
  const pages = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) =>
      readPage(path, { page: i + 2, limit }, validate, signal),
    ),
  );
  pages.forEach(({ pagination }, i) => {
    if (pagination.page !== i + 2 || pagination.total !== total || pagination.totalPages !== totalPages) {
      throw new Error("Backend pagination changed or is inconsistent while aggregating the catalog");
    }
  });
  const rows = [first, ...pages].flatMap(({ items }) => items);
  if (rows.length !== total) throw new Error("Backend pagination item count is inconsistent");
  return visibleCategories(rows);
}
