"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";
import { cmsAssetUrl, protectedCmsAssetPath } from "@/cms/lib/api/asset-url";
import { staticSession } from "@/cms/lib/api/static-runtime";

export function CmsAssetImage({ src: value, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  const [resolved, setResolved] = useState<{ value: string; url: string }>();
  const protectedPath = protectedCmsAssetPath(value);
  useEffect(() => {
    if (!protectedPath) return;
    const request = new AbortController();
    let objectUrl: string | undefined;
    void staticSession.authenticatedAsset(protectedPath, request.signal).then(blob => {
      if (request.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setResolved({ value, url: objectUrl });
    }).catch(() => undefined);
    return () => {
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [protectedPath, value]);
  const src = protectedPath ? resolved?.value === value ? resolved.url : null : cmsAssetUrl(value);
  if (!src) return <span role={props.alt ? "img" : undefined} aria-label={props.alt || undefined}
    className={props.className} style={{ display: "inline-block", maxWidth: "100%", width: props.width, height: props.height, ...props.style }} />;
  return <Image {...props} src={src} alt={props.alt} unoptimized />;
}

export function CmsArticleImage(props: { src: string; alt: string; className?: string }) {
  return <CmsAssetImage {...props} width={960} height={540} style={{ width: "100%", height: "auto" }} />;
}
