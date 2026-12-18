"use client";

import { Suspense, useEffect, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CmsLoginScreen } from "@/cms/features/auth/components/login-screen/login-screen";
import { CmsAuthLoading, useStaticCmsSession } from "@/cms/features/auth/components/static-auth-runtime";
import { logoutOutcome, staticSession } from "@/cms/lib/api/static-runtime";
import { sanitizeCmsRedirect } from "@/cms/features/auth/lib/redirect";

const errors: Record<string, string> = {
  locked: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
  "session-expired": "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  forbidden: "Tài khoản không có quyền truy cập CMS.",
  unavailable: "Hệ thống xác thực đang tạm thời gián đoạn.",
};
const notices: Record<string, string> = {
  revoked: "Bạn đã đăng xuất và phiên trên máy chủ đã được thu hồi.",
  unverified: "Phiên trên thiết bị đã được xóa, nhưng chưa thể xác nhận thu hồi phiên trên máy chủ. Nếu cần thu hồi ngay, hãy liên hệ quản trị viên.",
};

function CmsLoginContent() {
  const query = useSearchParams();
  const router = useRouter();
  const { status } = useStaticCmsSession();
  const outcome = useSyncExternalStore(staticSession.subscribe, logoutOutcome, () => null);
  const redirectTo = sanitizeCmsRedirect(query.get("redirect"));
  useEffect(() => { if (status === "authenticated") router.replace(redirectTo); }, [redirectTo, router, status]);
  if (status === "authenticated") return <CmsAuthLoading />;
  return <CmsLoginScreen message={errors[query.get("error") ?? ""] ?? errors[status]} notice={outcome ? notices[outcome] : undefined} redirectTo={redirectTo} />;
}

export default function CmsLoginPage() {
  return <Suspense fallback={<CmsAuthLoading />}><CmsLoginContent /></Suspense>;
}
