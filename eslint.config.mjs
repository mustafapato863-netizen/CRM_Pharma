import { FlatCompat } from "@eslint/eslintrc";
import { defineConfig, globalIgnores } from "eslint/config";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

export default defineConfig([
  ...compat.extends("next/core-web-vitals"),
  {
    // Transitional legacy rules; tighten feature-by-feature during the MUI migration.
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react/no-children-prop": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  globalIgnores([".next/**", ".next-e2e/**", ".next-assistant/**", ".next-saas/**", ".next-hardening/**", "node_modules/**", "next-env.d.ts"]),
]);
