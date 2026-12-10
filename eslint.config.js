import js from "@eslint/js";
import tseslint from "typescript-eslint";

const nondeterminism = [
  { object: "Math", property: "random", message: "Use RandomPort (seeded) in core/sim." },
  { object: "Date", property: "now", message: "Use ClockPort in core/sim." },
  { object: "performance", property: "now", message: "Use ClockPort in core/sim." },
];

export default tseslint.config(
  // packages/app/android: the native project of the APK; `cap sync` copies the web build into it (ADR-0079).
  { ignores: ["**/dist/**", "packages/app/android/**", "**/coverage/**", "reports/**", "playwright-report/**", "test-results/**", "node_modules/**", ".claude/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
    },
  },
  {
    // Domain and simulation: strict typing and full determinism.
    files: ["packages/core/src/**/*.ts", "packages/sim/src/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-properties": ["error", ...nondeterminism],
      "no-restricted-syntax": ["error", { selector: "NewExpression[callee.name='Date']", message: "Use ClockPort in core/sim." }],
    },
  },
  {
    // Guard against god objects and god functions (ADR-0031). Blank lines and comments do not count.
    files: ["packages/*/src/**/*.ts", "packages/*/src/**/*.tsx", "tools/*/src/**/*.ts"],
    rules: {
      "max-lines": ["error", { max: 500, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 120, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // Data tables, not logic: content of the districts, the item catalogue, the city kit's model table.
    files: [
      "packages/sim/src/content/district-*.ts",
      // Generated from map data by tools/osm-import (ADR-0042).
      "packages/sim/src/content/lublin/*.generated.ts",
      // The city map's game layer baked from the scenes (`pnpm map:bake`, ADR-0115 B3c5c3a).
      "packages/app/src/*.generated.ts",
      "packages/core/src/items/catalog.ts",
      "packages/engine/src/renderer/city-kit-data.ts",
    ],
    rules: { "max-lines": "off" },
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "**/test/**"],
    rules: { "@typescript-eslint/no-non-null-assertion": "off" },
  },
  {
    files: ["**/*.cjs", "tools/**/*.mjs", "e2e/**/*.ts", "playwright.config.ts"],
    languageOptions: { globals: { process: "readonly", console: "readonly", require: "readonly", module: "writable", __dirname: "readonly" } },
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
);
