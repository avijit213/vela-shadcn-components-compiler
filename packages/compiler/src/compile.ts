import { transformShadcnSource } from "./transforms/ast-transform.ts";
import type { CompileOptions, CompileResult } from "./types.ts";

/**
 * Compiles a React/Radix/Base UI shadcn component into idiomatic Vela TSX,
 * optionally validating the emitted code against Vela's own compiler.
 *
 * @param source - Raw upstream shadcn TSX source code.
 * @param options - Compilation options and optional Vela compiler validator.
 * @returns Emitted Vela TSX code, diagnostics, and transformation telemetry.
 */
export function compileShadcnComponent(source: string, options?: CompileOptions): CompileResult {
  const filename = options?.filename ?? "component.tsx";
  const runtimeImport = options?.runtimeImport ?? "@vela/shadcn-runtime";
  const result = transformShadcnSource(source, filename, runtimeImport);

  if (options?.validateWithVela) {
    options.validateWithVela(result.code, filename);
  }

  return result;
}
