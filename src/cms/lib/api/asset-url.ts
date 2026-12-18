export function isProtectedCmsAsset(value: string) {
  return value.startsWith("/uploads/");
}

/** Do not send private paths to a normal image element. */
export function cmsAssetUrl(value: string) {
  if (isProtectedCmsAsset(value)) return null;
  if (/^(?:https?:|blob:|data:)/i.test(value)) return value;
  return value.startsWith("/") && !value.startsWith("//") ? value : null;
}
