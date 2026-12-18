"use client";

import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LandingDataUnavailable } from "@/landing/components/ui/landing-data-unavailable";

export function LandingQueries({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function rawSearchParams(params: URLSearchParams) {
  return Object.fromEntries(Array.from(new Set(params.keys()), key => {
    const values = params.getAll(key);
    return [key, values.length === 1 ? values[0] : values];
  }));
}

export function RuntimeRedirect({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(href); }, [href, router]);
  return <p role="status" className="py-40 text-center">Đang chuyển trang… <Link href={href}>Tiếp tục</Link></p>;
}

export function MissingContent() {
  return <main className="min-h-[70vh] py-40 text-center">
    <h1 className="text-headline-md">Không tìm thấy nội dung</h1>
    <Link href="/">Về trang chủ</Link>
  </main>;
}

export function RuntimeContent<T>({ resource, load, loading, unavailable, children }: {
  resource: readonly unknown[];
  load: (signal: AbortSignal) => Promise<T>;
  loading: ReactNode;
  unavailable: string;
  children: (data: T, retry: () => void) => ReactNode;
}) {
  const result = useQuery({ queryKey: resource, queryFn: ({ signal }) => load(signal) });
  if (result.isPending) return loading;
  if (result.isError) return <LandingDataUnavailable title={unavailable} onRetry={() => { void result.refetch(); }} />;
  return children(result.data, () => { void result.refetch(); });
}
