import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import { defineConfig } from "eslint/config";

export default defineConfig([
  // Config base para JS/TS
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      react,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...react.configs.flat.recommended.rules,
      // ✅ Reglas personalizadas útiles
      "react/react-in-jsx-scope": "off", // ❌ No hace falta importar React
      "react/jsx-uses-react": "off",
      "no-unused-vars": "warn",
      "no-unreachable": "warn",
      //"@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
    },
    settings: {
      react: {
        version: "detect", // Detecta versión automáticamente
      },
    },
  },
]);
