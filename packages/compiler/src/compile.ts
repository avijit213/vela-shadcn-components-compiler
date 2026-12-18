import { type AdapterSchema, SHADCN_ADAPTER_SCHEMA } from "@vela/shadcn-schema";
import { compileWithRust } from "./rust-bridge.ts";
import { transformShadcnSource } from "./transforms/ast-transform.ts";
import type { CompileOptions, CompileResult } from "./types.ts";
import { type VelaShadcnPluginOptions, velaShadcnPlugin } from "./vite-plugin.ts";

/**
 * Compiles a React/shadcn TSX component source string into Vela TSX using the provided
 * {@link AdapterSchema} (defaulting to {@link SHADCN_ADAPTER_SCHEMA}), optionally running
 * `@vela/compiler` validation via `options.validateWithVela`.
 */
export function compileShadcnComponent(sourceText: string, options?: CompileOptions): CompileResult {
  const filename = options?.filename ?? "Component.tsx";
  const adapter = options?.adapter ?? SHADCN_ADAPTER_SCHEMA;
  const runtimeImport = options?.runtimeImport ?? adapter.runtimePackage;
  const result =
    options?.useRust === false
      ? transformShadcnSource(sourceText, filename, runtimeImport, adapter)
      : (compileWithRust(sourceText, filename, runtimeImport, adapter) ??
        transformShadcnSource(sourceText, filename, runtimeImport, adapter));

  if (options?.validateWithVela) {
    options.validateWithVela(result.code, filename);
  }

  return result;
}

/**
 * Factory creating a reusable compiler & Vite plugin bound to a specific {@link AdapterSchema}.
 */
export function createAdapterCompiler(
  adapter: AdapterSchema,
  defaults?: {
    readonly runtimeImport?: string | undefined;
    readonly validateWithVela?: ((code: string, filename: string) => void) | undefined;
  },
) {
  return {
    adapter,
    compile(sourceText: string, filename = "Component.tsx"): CompileResult {
      return compileShadcnComponent(sourceText, {
        filename,
        adapter,
        runtimeImport: defaults?.runtimeImport ?? adapter.runtimePackage,
        validateWithVela: defaults?.validateWithVela,
      });
    },
    vitePlugin(opts?: Omit<VelaShadcnPluginOptions, "adapter">) {
      return velaShadcnPlugin({
        ...opts,
        adapter,
        runtimeImport: opts?.runtimeImport ?? defaults?.runtimeImport ?? adapter.runtimePackage,
      });
    },
  };
}
