"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { CmsShell } from "@/cms/components/layout/cms-shell";
import { NotificationBell } from "@/cms/features/notification-center/components/notification-bell/notification-bell";
import { syncStaticSession, staticSession } from "@/cms/lib/api/static-runtime";
import { authorizationScope } from "../session/static-session";
import { CmsSessionState } from "./session-state";
import { cmsLoginUrl } from "../lib/redirect";
import { toCmsProfileUser } from "../types";

export function useStaticCmsSession() {
  return useSyncExternalStore(staticSession.subscribe, staticSession.snapshot, staticSession.serverSnapshot);
}

export function CmsAuthRuntime({ children }: { children: ReactNode }) {
  const query = useQueryClient();
  useEffect(() => {
    let principal: string | null = null;
    const clear = staticSession.subscribe(() => {
      const session = staticSession.snapshot();
      const next = session.status === "authenticated" ? authorizationScope(session.user) : null;
      if (next !== principal || !next) {
        void query.cancelQueries();
        query.clear();
      }
      principal = next;
    });
    return clear;
  }, [query]);
  useObserveStaticCmsSession();
  return children;
}

/** A protected entry point must notice both remote grants and browser session changes. */
export function useObserveStaticCmsSession() {
  useEffect(() => {
    window.addEventListener("storage", syncStaticSession);
    const revalidate = () => {
      if (document.visibilityState === "visible" && staticSession.snapshot().status === "authenticated")
        void staticSession.me().catch(() => undefined);
    };
    window.addEventListener("focus", revalidate);
    document.addEventListener("visibilitychange", revalidate);
    void staticSession.start();
    return () => {
      window.removeEventListener("storage", syncStaticSession);
      window.removeEventListener("focus", revalidate);
      document.removeEventListener("visibilitychange", revalidate);
    };
  }, []);
}

export function CmsAuthLoading() {
  return <main className="cms-auth-layout" aria-busy="true"><p role="status">Đang xác minh phiên đăng nhập…</p></main>;
}

function LoginRedirect({ reason }: { reason?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const query = params.toString();
  useEffect(() => {
    router.replace(cmsLoginUrl(pathname + (query ? "?" + query : ""), reason));
  }, [pathname, query, reason, router]);
  return <CmsAuthLoading />;
}

export function CmsAuthGuard({ children, shell = true }: { children: ReactNode; shell?: boolean }) {
  const session = useStaticCmsSession();
  if (session.status === "loading") return <CmsAuthLoading />;
  if (session.status === "forbidden") return <CmsSessionState kind="forbidden" />;
  if (session.status === "unavailable") return <CmsSessionState kind="unavailable" onRetry={() => { void staticSession.start(); }} />;
  if (session.status !== "authenticated") {
    return <Suspense fallback={<CmsAuthLoading />}><LoginRedirect reason={session.status === "locked" ? "locked" : session.status === "expired" ? "session-expired" : undefined} /></Suspense>;
  }
  return <Fragment key={authorizationScope(session.user)}>
    {shell ? <CmsShell user={toCmsProfileUser(session.user)} notificationSlot={<NotificationBell />}>{children}</CmsShell> : children}
  </Fragment>;
}
