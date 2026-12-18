import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";
import { isDeletedPost, isPost, isPostList } from "../lib/post-data";
import type { Post, PostCreateInput, PostList, PostListParams, PostPatchInput } from "../types";

export async function getPosts(params: PostListParams, signal?: AbortSignal): Promise<PostList> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/posts", query: params, cache: "no-store", signal, validate: isPostList })).data;
}
export async function getPost(id: string, signal?: AbortSignal): Promise<Post> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/posts/${encodeURIComponent(id)}`, cache: "no-store", signal, validate: isPost })).data;
}
export async function createPost(input: PostCreateInput): Promise<Post> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/posts", method: "POST", body: input, cache: "no-store", validate: isPost })).data;
}
export async function updatePost(id: string, input: PostPatchInput): Promise<Post> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/posts/${encodeURIComponent(id)}`, method: "PATCH", body: input, cache: "no-store", validate: isPost })).data;
}
export async function publishPost(id: string): Promise<Post> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/posts/${encodeURIComponent(id)}/publish`, method: "PATCH", cache: "no-store", validate: isPost })).data;
}
export async function deletePost(id: string): Promise<{ id: string }> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/posts/${encodeURIComponent(id)}`, method: "DELETE", cache: "no-store", validate: isDeletedPost })).data;
}
