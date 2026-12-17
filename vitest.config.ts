import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { defineConfig } from "vitest/config";

interface VelaCompiler {
  transform(
    code: string,
    options: { readonly target: "client" | "server"; readonly filename: string; readonly dev: boolean },
  ): { readonly code: string; readonly map?: unknown };
}

let cachedCompiler: VelaCompiler | null = null;

async function getVelaCompiler(): Promise<VelaCompiler> {
  if (cachedCompiler !== null) return cachedCompiler;
  const cacheDir = resolve(import.meta.dirname, "node_modules/.cache");
  mkdirSync(cacheDir, { recursive: true });
  const outfile = join(cacheDir, "vela-compiler.mjs");
  await build({
    entryPoints: [resolve(import.meta.dirname, "../vela/packages/compiler/compiler/src/index.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile,
    external: ["@babel/core"],
    define: { __DEV__: "true" },
    logLevel: "silent",
  });
  const mod: unknown = await import(pathToFileURL(outfile).href);
  cachedCompiler = mod as VelaCompiler;
  return cachedCompiler;
}

export default defineConfig({
  define: { __DEV__: "true" },
  oxc: { jsx: "preserve" },
  plugins: [
    {
      name: "vela-test-tsx",
      enforce: "pre",
      async transform(code: string, id: string) {
        if (!id.endsWith(".tsx")) return null;
        const compiler = await getVelaCompiler();
        const result = compiler.transform(code, { target: "client", filename: id, dev: true });
        return { code: result.code };
      },
    },
  ],
  test: {
    include: ["packages/*/test/**/*.test.{ts,tsx}"],
  },
});
