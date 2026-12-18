import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    // Ignore generated artifacts only; keep fixture source in lint coverage.
    "tests/fixtures/static-routing-poc/.next/**",
    "tests/fixtures/static-routing-poc/out/**",
    "build/**",
    "next-env.d.ts",
    "src phone-server/**",
    ".migration/phone-server-src/**",
  ]),
]);

export default eslintConfig;
