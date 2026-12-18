import { CmsAssetImage } from "@/cms/components/image/cms-asset-image";
import { getBannerPositionLabel } from "@/lib/banner/positions";
import type { Banner } from "../../types";
import styles from "./banner-list-item.module.css";
export function BannerListItem({ banner }: { banner: Banner }) { return <div className={styles.item}><CmsAssetImage src={banner.desktopImageUrl} alt="" width={88} height={52} unoptimized /><span><strong>{banner.title}</strong><small>{getBannerPositionLabel(banner.position)} · Thứ tự {banner.sortOrder}</small></span></div>; }
