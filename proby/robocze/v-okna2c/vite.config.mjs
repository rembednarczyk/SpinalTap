const W = process.env.ROOT;
const { default: react } = await import(`${W}/packages/app/node_modules/@vitejs/plugin-react/dist/index.js`);
export default {
  root: import.meta.dirname, cacheDir: process.env.CACHE, plugins: [react()], base: "./",
  build: { outDir: process.env.OUT, emptyOutDir: true, minify: false, target: "es2022" },
  resolve: { alias: [
    { find: "@ui", replacement: `${W}/packages/ui/src` }, { find: "@appsrc", replacement: `${W}/packages/app/src` }, { find: "@coretest", replacement: `${W}/packages/core/test` },
    { find: /^@seki\/core$/, replacement: `${W}/packages/core/src/index.ts` },
    { find: /^(react|react-dom)($|\/)/, replacement: `${W}/packages/ui/node_modules/$1$2` },
  ] },
};
