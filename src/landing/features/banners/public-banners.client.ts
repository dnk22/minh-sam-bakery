import { browserAssetBase, publicApi } from "@/lib/api/browser-public";
import type { BannerPosition } from "@/lib/banner/positions";

import {
  isBannerResponseArray,
  normalizeLandingBanner,
  selectLandingBanners,
} from "./banner-data";

export async function getPublicLandingBanners(position: BannerPosition, signal?: AbortSignal) {
  const response = await publicApi({
    path: "/api/v1/public/banners",
    query: { position },
    signal,
    cache: "no-store",
    validate: isBannerResponseArray,
  });
  const baseUrl = browserAssetBase() ?? "";
  const normalized = response.data.flatMap((item) => {
    const banner = normalizeLandingBanner(item, baseUrl, position);
    return banner ? [banner] : [];
  });
  return selectLandingBanners(normalized);
}
