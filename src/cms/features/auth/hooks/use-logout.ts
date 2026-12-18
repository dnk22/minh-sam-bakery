"use client";

import { withPageLoading } from "@/shared/stores/page-loading.store";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { currentSignOutSignal, recordLogoutOutcome } from "@/cms/lib/api/static-runtime";
import { authApi, AuthClientError } from "@/cms/features/auth/api/auth.client";

export function useLogout() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logout = useCallback(async () => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const operation = withPageLoading(() => authApi.logout());
      const signal = currentSignOutSignal();
      const result = await operation;
      if (result.localSessionCleared) {
        queryClient.clear();
        if (currentSignOutSignal() !== signal) return;
        recordLogoutOutcome(signal, result.revoked);
        window.location.replace("/cms/login/?notice=logout");
        return;
      }
      setError("Không thể đăng xuất lúc này. Vui lòng thử lại.");
    } catch (caught) {
      if (caught instanceof AuthClientError && caught.localSessionCleared) {
        queryClient.clear();
        window.location.replace("/cms/login/");
        return;
      }
      setError(caught instanceof AuthClientError ? caught.message : "Không thể kết nối tới máy chủ để đăng xuất.");
    } finally {
      setPending(false);
    }
  }, [pending, queryClient]);

  return { error, logout, pending };
}
