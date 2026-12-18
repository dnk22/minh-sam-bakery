type Resource = "category" | "product" | "article" | "themePreview" | "cmsPost";

export const staticContentPaths = {
  category: "/danh-muc/chi-tiet/",
  product: "/danh-muc/san-pham/",
  article: "/tin-tuc/chi-tiet/",
  themePreview: "/theme-preview/",
  cmsPost: "/cms/posts/chi-tiet/",
} as const satisfies Record<Resource, string>;

const primaryKeys = {
  category: "slug", product: "slug", article: "slug", themePreview: "id", cmsPost: "id",
} as const satisfies Record<Resource, string>;

function validSegment(value: string | null): value is string {
  return !!value && value.length <= 160 && value !== "." && value !== ".." &&
    /^[\p{L}\p{M}\p{N}_.~-]+$/u.test(value);
}

export function parseStaticContentRoute(resource: Resource, query: URLSearchParams) {
  const id = query.get(primaryKeys[resource]);
  const category = resource === "product" ? query.get("category") : null;
  if (!validSegment(id) || (resource === "product" && !validSegment(category))) return null;
  return { id, category };
}

export function buildStaticContentRoute(
  resource: Resource,
  id: string,
  options: { category?: string; query?: URLSearchParams } = {},
) {
  const query = new URLSearchParams(options.query);
  if (resource === "product") query.set("category", options.category ?? "");
  query.set(primaryKeys[resource], id);
  if (!parseStaticContentRoute(resource, query)) throw new Error("Invalid static content route");
  return staticContentPaths[resource] + "?" + query.toString();
}
