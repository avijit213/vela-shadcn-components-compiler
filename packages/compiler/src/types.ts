/**
 * Diagnostic emitted during shadcn-to-Vela compilation.
 */
export interface CompileDiagnostic {
  readonly level: "info" | "warning" | "error";
  readonly code: string;
  readonly message: string;
}

/**
 * Options controlling shadcn-to-Vela TSX compilation.
 */
export interface CompileOptions {
  readonly filename?: string | undefined;
  /** Import specifier used for `@vela/shadcn-runtime` helpers (`cn`, compound primitives, `Slot`). */
  readonly runtimeImport?: string | undefined;
  /** Optional Vela `@vela/compiler` validation callback for checking client + server output. */
  readonly validateWithVela?: ((code: string, filename: string) => void) | undefined;
}

/**
 * Output of compiling a React/shadcn TSX source file into Vela TSX.
 */
export interface CompileResult {
  readonly code: string;
  readonly diagnostics: readonly CompileDiagnostic[];
  readonly convertedHooks: readonly string[];
  readonly rewrittenImports: readonly string[];
}
