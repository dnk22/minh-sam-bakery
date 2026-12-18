"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CmsAuthLoading } from "@/cms/features/auth/components/static-auth-runtime";

function OrdersRedirect() {
  const query = useSearchParams().toString();
  const router = useRouter();
  useEffect(() => { router.replace("/cms/orders/pending/" + (query ? "?" + query : "")); }, [query, router]);
  return <CmsAuthLoading />;
}

export default function CmsOrdersIndex() {
  return <Suspense fallback={<CmsAuthLoading />}><OrdersRedirect /></Suspense>;
}
