import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";

import { isDeletedProduct, isProduct, isProductList } from "../lib/product-data";
import type { Product, ProductList, ProductListParams, ProductWriteInput } from "../types";

export async function getProducts(params: ProductListParams, signal?: AbortSignal): Promise<ProductList> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/products", query: params, cache: "no-store", signal, validate: isProductList })).data;
}

export async function getProduct(id: string, signal?: AbortSignal): Promise<Product> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/products/${encodeURIComponent(id)}`, cache: "no-store", signal, validate: isProduct })).data;
}
export async function createProduct(input: ProductWriteInput): Promise<Product> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/products", method: "POST", body: input, cache: "no-store", validate: isProduct })).data;
}
export async function updateProduct(id: string, input: Partial<ProductWriteInput>): Promise<Product> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/products/${encodeURIComponent(id)}`, method: "PATCH", body: input, cache: "no-store", validate: isProduct })).data;
}
export async function deleteProduct(id: string): Promise<{ id: string }> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/products/${encodeURIComponent(id)}`, method: "DELETE", cache: "no-store", validate: isDeletedProduct })).data;
}
