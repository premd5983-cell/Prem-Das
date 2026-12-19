import { defineConfig } from "eslint/config";
import next from "eslint-config-next";
import firebaseSecurityRules from "@firebase/eslint-plugin-security-rules";

export default defineConfig([
  {
    ignores: [
      ".next/**",
      ".next-dev/**",
      "dist/**",
      "out/**",
      "node_modules/**",
      ".playwright-cli/**",
    ],
  },
  {
    extends: [...next],
  },
  firebaseSecurityRules.configs["flat/recommended"],
]);
