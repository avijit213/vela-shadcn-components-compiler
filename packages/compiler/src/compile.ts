import { SHADCN_ADAPTER_SCHEMA } from "@vela/shadcn-schema";
import { transformShadcnSource } from "./transforms/ast-transform.ts";
import type { CompileOptions, CompileResult } from "./types.ts";

/**
 * Compiles a React/shadcn TSX component source string into Vela TSX using the provided
 * {@link AdapterSchema} (defaulting to {@link SHADCN_ADAPTER_SCHEMA}), optionally running
 * `@vela/compiler` validation via `options.validateWithVela`.
 */
export function compileShadcnComponent(sourceText: string, options?: CompileOptions): CompileResult {
  const filename = options?.filename ?? "Component.tsx";
  const adapter = options?.adapter ?? SHADCN_ADAPTER_SCHEMA;
  const runtimeImport = options?.runtimeImport ?? adapter.runtimePackage;
  const result = transformShadcnSource(sourceText, filename, runtimeImport, adapter);

  if (options?.validateWithVela) {
    options.validateWithVela(result.code, filename);
  }

  return result;
}
