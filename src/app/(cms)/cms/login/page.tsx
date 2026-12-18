"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CmsLoginScreen } from "@/cms/features/auth/components/login-screen/login-screen";
import { CmsAuthLoading, useStaticCmsSession } from "@/cms/features/auth/components/static-auth-runtime";
import { sanitizeCmsRedirect } from "@/cms/features/auth/lib/redirect";

const errors: Record<string, string> = {
  locked: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
  "session-expired": "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  forbidden: "Tài khoản không có quyền truy cập CMS.",
  unavailable: "Hệ thống xác thực đang tạm thời gián đoạn.",
};
const notices: Record<string, string> = {
  logout: "Bạn đã đăng xuất và phiên trên máy chủ đã được thu hồi.",
  "logout-local": "Phiên trên thiết bị đã được xóa, nhưng chưa thể xác nhận thu hồi token với máy chủ.",
};

function CmsLoginContent() {
  const query = useSearchParams();
  const router = useRouter();
  const { status } = useStaticCmsSession();
  const redirectTo = sanitizeCmsRedirect(query.get("redirect"));
  useEffect(() => { if (status === "authenticated") router.replace(redirectTo); }, [redirectTo, router, status]);
  if (status === "authenticated") return <CmsAuthLoading />;
  return <CmsLoginScreen message={errors[query.get("error") ?? ""] ?? errors[status]} notice={notices[query.get("notice") ?? ""]} redirectTo={redirectTo} />;
}

export default function CmsLoginPage() {
  return <Suspense fallback={<CmsAuthLoading />}><CmsLoginContent /></Suspense>;
}
