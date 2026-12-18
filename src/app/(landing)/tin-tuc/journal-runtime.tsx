"use client";

import { useSearchParams } from "next/navigation";
import { RuntimeContent, RuntimeRedirect, rawSearchParams } from "@/landing/components/runtime/content-runtime";
import { getPublicPosts } from "@/landing/features/journal/api";
import { JournalListingPage, JournalLoadingState } from "@/landing/features/journal/journal-listing-page";
import { buildJournalPageHref, parseJournalSearchParams } from "@/landing/features/journal/query";

export function JournalRuntime() {
  const query = parseJournalSearchParams(rawSearchParams(useSearchParams()));
  return <RuntimeContent resource={["landing", "journal", query]} load={signal => getPublicPosts(query, signal)}
    loading={<JournalLoadingState />} unavailable="Chưa thể tải Journal">
    {data => data.pagination.totalPages > 0 && query.page > data.pagination.totalPages
      ? <RuntimeRedirect href={buildJournalPageHref(data.pagination.totalPages, query.search)} />
      : <JournalListingPage data={data} search={query.search} />}
  </RuntimeContent>;
}
