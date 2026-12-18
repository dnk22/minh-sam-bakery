"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MissingContent, RuntimeContent } from "@/landing/components/runtime/content-runtime";
import { ArticleDetailPage } from "@/landing/features/journal/article-detail-page";
import { getPublicPost, getRelatedPublicPosts } from "@/landing/features/journal/api";
import { JournalLoadingState } from "@/landing/features/journal/journal-listing-page";
import { ApiClientError } from "@/lib/api/client";
import { parseStaticContentRoute } from "@/shared/routing/static-content-routes";

async function readArticle(slug: string, signal: AbortSignal) {
  try {
    const article = await getPublicPost(slug, signal);
    if (!article || article.status !== "PUBLISHED") return null;
    if (article.slug !== slug) throw new Error("Mismatched article");
    return { article, related: await getRelatedPublicPosts(slug, 3, signal).catch(() => []) };
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

function ArticleContent() {
  const resource = parseStaticContentRoute("article", useSearchParams());
  if (!resource) return <MissingContent />;
  const slug = resource.id;
  return <RuntimeContent resource={["landing", "article", slug]} load={signal => readArticle(slug, signal)}
    loading={<JournalLoadingState />} unavailable="Chưa thể mở bài viết">
    {result => result ? <ArticleDetailPage article={result.article} related={result.related} /> : <MissingContent />}
  </RuntimeContent>;
}

export default function ArticleRoute() {
  return <Suspense fallback={<JournalLoadingState />}><ArticleContent /></Suspense>;
}
