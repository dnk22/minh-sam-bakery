import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";
import { isBanner, isBannerList, isDeletedBanner } from "../lib/banner-data";
import type { Banner, BannerList, BannerListParams, CreateBannerInput, UpdateBannerInput } from "../types";
export async function getBanners(params: BannerListParams, signal?: AbortSignal): Promise<BannerList> { return (await cmsBrowserApi.authenticated({ path: "/api/v1/banners", query: params, cache: "no-store", signal, validate: isBannerList })).data; }
export async function getBanner(id: string, signal?: AbortSignal): Promise<Banner> { return (await cmsBrowserApi.authenticated({ path: `/api/v1/banners/${encodeURIComponent(id)}`, cache: "no-store", signal, validate: isBanner })).data; }
export async function createBanner(input: CreateBannerInput): Promise<Banner> { return (await cmsBrowserApi.authenticated({ path: "/api/v1/banners", method: "POST", body: input, cache: "no-store", validate: isBanner })).data; }
export async function updateBanner(id: string, input: UpdateBannerInput): Promise<Banner> { return (await cmsBrowserApi.authenticated({ path: `/api/v1/banners/${encodeURIComponent(id)}`, method: "PATCH", body: input, cache: "no-store", validate: isBanner })).data; }
export async function deleteBanner(id: string): Promise<{ id: string }> { return (await cmsBrowserApi.authenticated({ path: `/api/v1/banners/${encodeURIComponent(id)}`, method: "DELETE", cache: "no-store", validate: isDeletedBanner })).data; }
