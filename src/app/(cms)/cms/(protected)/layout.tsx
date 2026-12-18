import type { ReactNode } from "react";
import { CmsAuthGuard } from "@/cms/features/auth/components/static-auth-runtime";

export default function ProtectedCmsLayout({ children }: { children: ReactNode }) {
  return <CmsAuthGuard>{children}</CmsAuthGuard>;
}
