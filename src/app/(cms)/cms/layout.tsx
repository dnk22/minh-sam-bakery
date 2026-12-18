import type { Metadata } from "next";
import type { ReactNode } from "react";

import { CmsAuthRuntime } from "@/cms/features/auth/components/static-auth-runtime";
import { CmsQueryProvider } from "@/cms/providers/query-provider";
import { CmsPreferencesProvider } from "@/cms/context/cms-preferences";
import { CmsConfirmProvider } from "@/cms/context/cms-confirm";
import { getCmsThemeBootstrapScript } from "@/cms/theme/color-theme-presets";
import "@/cms/styles/cms.css";
import "@/cms/styles/cms-color-themes.css";

export const metadata: Metadata = {
  title: "CMS | Minh Sâm Bakery",
  robots: { index: false, follow: false },
};

export default function CmsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: getCmsThemeBootstrapScript(),
        }}
      />
      <CmsPreferencesProvider><CmsConfirmProvider><CmsQueryProvider><CmsAuthRuntime>{children}</CmsAuthRuntime></CmsQueryProvider></CmsConfirmProvider></CmsPreferencesProvider>
    </>
  );
}
