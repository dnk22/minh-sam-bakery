"use client";

import { normalizeBannerConfig } from "@/lib/banner/banner-config";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { activeBannerIndex, adjacentBannerId, bannerRenderMode } from "../../banner-data";
import type { BannerFallback, LandingBanner } from "../../types";
import styles from "./banner-media.module.css";

type BannerMediaProps = {
  onActiveBannerChange?: (banner: LandingBanner | undefined) => void;
  banners: LandingBanner[];
  fallback: BannerFallback;
  className?: string;
  imageClassName?: string;
  linkMedia?: boolean;
  priority?: boolean;
  controlsPlacement?: "default" | "below-header";
};

function Picture({ desktop, mobile, alt, imageClassName, eager, onError }: {
  desktop: string;
  mobile?: string | null;
  alt: string;
  imageClassName?: string;
  eager?: boolean;
  onError?: () => void;
}) {
  const [mobileFailed, setMobileFailed] = useState(false);
  return <picture className="block h-full w-full">
    {mobile && !mobileFailed ? <source media="(max-width: 767px)" srcSet={mobile} /> : null}
    <img alt={alt} className={imageClassName ?? "h-full w-full object-cover"} decoding="async" fetchPriority={eager ? "high" : "auto"} loading={eager ? "eager" : "lazy"} onError={event => { if (mobile && !mobileFailed && event.currentTarget.currentSrc !== event.currentTarget.src) setMobileFailed(true); else onError?.(); }} src={desktop} />
  </picture>;
}

function Media({ banner, fallback, failed, imageClassName, eager, linkMedia, onError }: {
  banner?: LandingBanner;
  fallback: BannerFallback;
  failed: boolean;
  imageClassName?: string;
  eager?: boolean;
  linkMedia: boolean;
  onError?: () => void;
}) {
  const picture = <Picture key={`${banner?.id ?? "fallback"}:${failed}:${banner?.updatedAt ?? ""}`}
    alt={banner && !failed ? banner.title : fallback.alt}
    desktop={banner && !failed ? banner.desktopImageUrl : fallback.desktopImageUrl}
    eager={eager}
    imageClassName={imageClassName}
    mobile={banner && !failed ? banner.mobileImageUrl : fallback.mobileImageUrl}
    onError={banner && !failed ? onError : undefined}
  />;
  if (!banner?.link || failed || !linkMedia) return picture;
  const external = banner.link.startsWith("http://") || banner.link.startsWith("https://");
  return <a aria-label={banner.title} className={styles.mediaLink} href={banner.link} rel={external ? "noreferrer" : undefined} target={external ? "_blank" : undefined}>{picture}</a>;
}

export function BannerMedia({ banners, fallback, className, imageClassName, linkMedia = true, priority = false, controlsPlacement = "default", onActiveBannerChange }: BannerMediaProps) {
  const mode = bannerRenderMode(banners.length);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const touchStart = useRef<number | null>(null);
  const multiple = mode === "carousel";
  const activeIndex = activeBannerIndex(banners, selectedId);
  const activeBanner = banners[activeIndex];
  const activeConfig = normalizeBannerConfig(activeBanner?.position ?? "home_hero", activeBanner?.bannerConfig);
  useEffect(() => { onActiveBannerChange?.(activeBanner); }, [activeBanner, onActiveBannerChange]);

  useEffect(() => {
    if (!multiple || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => {
      setSelectedId((current) => adjacentBannerId(banners, current, 1));
    }, activeConfig.intervalMs);
    return () => window.clearTimeout(timer);
  }, [banners, multiple, paused, activeIndex, activeConfig.intervalMs]);

  const previous = () => setSelectedId((current) => adjacentBannerId(banners, current, -1));
  const next = () => setSelectedId((current) => adjacentBannerId(banners, current, 1));
  const markFailed = (imageKey: string) => setFailed((current) => {
    if (current.has(imageKey)) return current;
    const nextFailed = new Set(current);
    nextFailed.add(imageKey);
    return nextFailed;
  });

  if (mode === "fallback") return <div className={`${styles.root} ${className ?? "h-full w-full"}`}><Media failed={false} fallback={fallback} imageClassName={imageClassName} linkMedia={false} eager={priority} /></div>;

  return <div
    aria-label={multiple ? "Banner nổi bật" : undefined}
    aria-roledescription={multiple ? "carousel" : undefined}
    className={`${styles.root} ${controlsPlacement === "below-header" ? styles.controlsBelowHeader : ""} ${className ?? "h-full w-full"}`}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
    onFocus={() => setPaused(true)}
    onKeyDown={(event) => {
      if (!multiple) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); previous(); }
      if (event.key === "ArrowRight") { event.preventDefault(); next(); }
    }}
    onMouseEnter={() => setPaused(true)}
    onMouseLeave={() => setPaused(false)}
    onTouchEnd={(event) => {
      if (!multiple || touchStart.current === null) return;
      const distance = event.changedTouches[0]?.clientX ?? 0;
      if (Math.abs(distance - touchStart.current) > 40) {
        if (distance < touchStart.current) next();
        else previous();
      }
      touchStart.current = null;
    }}
    onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
    role={multiple ? "region" : undefined}
  >
    {banners.map((banner, bannerIndex) => {
      const imageKey = `${banner.id}\0${banner.updatedAt}\0${banner.desktopImageUrl}\0${banner.mobileImageUrl ?? ""}`;
      const isActive = bannerIndex === activeIndex;
      const config = normalizeBannerConfig(banner.position, banner.bannerConfig);
      return <div aria-hidden={!isActive} className={`${styles.slide} ${isActive ? styles.active : ""}`} inert={!isActive} key={banner.id} data-transition={activeConfig.transition} style={{ transitionDuration: `${activeConfig.transitionDurationMs}ms` }}>
        <div style={{height:"100%",width:"100%",opacity:config.opacity ?? 1}}><Media banner={banner} eager={priority && bannerIndex === 0} failed={failed.has(imageKey)} fallback={fallback} imageClassName={imageClassName} linkMedia={linkMedia} onError={() => markFailed(imageKey)} /></div>
        {banner.position === "home_hero" && <div aria-hidden="true" style={{position:"absolute",inset:0,background:"var(--color-primary, #350909)",opacity:config.overlayOpacity,pointerEvents:"none"}}/>}
      </div>;
    })}
    {multiple ? <>
      <div className={styles.controls}>
        <button aria-label="Banner trước" className={styles.control} onClick={previous} type="button"><ChevronLeft aria-hidden="true" className="size-5" /></button>
        <button aria-label="Banner tiếp theo" className={styles.control} onClick={next} type="button"><ChevronRight aria-hidden="true" className="size-5" /></button>
      </div>
      <div aria-label="Chọn banner" className={styles.indicators} role="group">
        {banners.map((banner, bannerIndex) => <button aria-label={`Xem banner ${bannerIndex + 1}: ${banner.title}`} aria-current={bannerIndex === activeIndex ? "true" : undefined} className={`${styles.indicator} ${bannerIndex === activeIndex ? styles.indicatorActive : ""}`} key={banner.id} onClick={() => setSelectedId(banner.id)} type="button" />)}
      </div>
    </> : null}
  </div>;
}
