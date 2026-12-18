import type { AdapterSchema } from "@vela/shadcn-schema";

/** Diagnostic emitted while compiling a React/shadcn component to Vela TSX. */
export interface CompileDiagnostic {
  readonly level: "info" | "warning" | "error";
  readonly code: string;
  readonly message: string;
}

/** Options controlling shadcn-to-Vela compilation. */
export interface CompileOptions {
  readonly filename?: string | undefined;
  readonly runtimeImport?: string | undefined;
  readonly adapter?: AdapterSchema | undefined;
  /** Whether to prefer the Rust OXC compiler (`true` by default). Set `false` to force TS fallback. */
  readonly useRust?: boolean | undefined;
  /** Optional `@vela/compiler` validation callback (runs client+server compile check). */
  readonly validateWithVela?: ((code: string, filename: string) => void) | undefined;
}

/** Result returned by {@link compileShadcnComponent}. */
export interface CompileResult {
  readonly code: string;
  readonly diagnostics: readonly CompileDiagnostic[];
  readonly convertedHooks: readonly string[];
  readonly rewrittenImports: readonly string[];
}
