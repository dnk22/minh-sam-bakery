"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CmsAuthLoading } from "@/cms/features/auth/components/static-auth-runtime";
import { PostEditLoader } from "@/cms/features/posts/components/post-edit-loader";
import { parseStaticContentRoute } from "@/shared/routing/static-content-routes";

function CmsEditPost() {
  const resource = parseStaticContentRoute("cmsPost", useSearchParams());
  return resource ? <PostEditLoader key={resource.id} id={resource.id} /> : <p>Không tìm thấy bài viết.</p>;
}

export default function CmsEditPostPage() {
  return <Suspense fallback={<CmsAuthLoading />}><CmsEditPost /></Suspense>;
}
