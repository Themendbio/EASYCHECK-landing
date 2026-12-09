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
    "build/**",
    "next-env.d.ts",
    // Next 가 빌드 때 만든 라우트 타입 사본 — 손으로 고치는 코드가 아니다
    "types/**",
    // 납품받은 페이지 동작 스크립트 — 브라우저가 그대로 읽는 파일이라 납품 형식을 유지한다
    "public/site.js",
  ]),
]);

export default eslintConfig;
