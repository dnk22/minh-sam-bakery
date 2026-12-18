import "@/landing/styles/interactive-cursors.css";

import { Suspense, type ReactNode } from "react";
import { LandingQueries } from "@/landing/components/runtime/content-runtime";
import { LandingShell } from "@/landing/components/runtime/landing-shell";

export default function LandingLayout({ children }: { children: ReactNode }) {
  return <LandingQueries><Suspense><LandingShell>{children}</LandingShell></Suspense></LandingQueries>;
}
