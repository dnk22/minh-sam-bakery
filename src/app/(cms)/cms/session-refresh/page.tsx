"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CmsAuthLoading, useStaticCmsSession } from "@/cms/features/auth/components/static-auth-runtime";
import { cmsLoginUrl, sanitizeCmsRedirect } from "@/cms/features/auth/lib/redirect";

function SessionRecoveryRoute() {
  const params = useSearchParams();
  const router = useRouter();
  const { status } = useStaticCmsSession();
  const target = sanitizeCmsRedirect(params.get("redirect"));
  useEffect(() => {
    if (status !== "loading") router.replace(status === "authenticated" ? target : cmsLoginUrl(target, status === "locked" ? "locked" : undefined));
  }, [router, status, target]);
  return <CmsAuthLoading />;
}

export default function CmsSessionRefreshPage() {
  return <Suspense fallback={<CmsAuthLoading />}><SessionRecoveryRoute /></Suspense>;
}
