import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { AdapterSchema } from "@vela/shadcn-schema";
import type { CompileDiagnostic, CompileResult } from "./types.ts";

interface NativeBinding {
  readonly compileReactToVelaJson: (
    sourceText: string,
    filename: string,
    adapterJson: string,
    runtimeImport?: string | null,
  ) => string;
}

interface WasmExports {
  readonly memory: WebAssembly.Memory;
  readonly vela_alloc: (len: number) => number;
  readonly vela_dealloc: (ptr: number, len: number) => void;
  readonly vela_compile: (ptr: number, len: number) => bigint;
}

let cachedNative: NativeBinding | null | undefined;
let cachedWasm: WasmExports | null | undefined;

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(MODULE_DIR, "..");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNativeBinding(value: unknown): value is NativeBinding {
  return isRecord(value) && typeof value["compileReactToVelaJson"] === "function";
}

function isWasmExports(exportsObj: WebAssembly.Exports): exportsObj is WasmExports & WebAssembly.Exports {
  const rec: Record<string, unknown> = exportsObj;
  return (
    rec["memory"] instanceof WebAssembly.Memory &&
    typeof rec["vela_alloc"] === "function" &&
    typeof rec["vela_dealloc"] === "function" &&
    typeof rec["vela_compile"] === "function"
  );
}

function getNativeCandidatePaths(): readonly string[] {
  const platformArch = `${process.platform}-${process.arch}`;
  return [
    resolve(PACKAGE_ROOT, "native", `vela-react.${platformArch}.node`),
    resolve(PACKAGE_ROOT, "native", "vela-react.node"),
  ];
}

function loadNativeBinding(): NativeBinding | null {
  if (cachedNative !== undefined) {
    return cachedNative;
  }
  const req = createRequire(import.meta.url);
  for (const candidate of getNativeCandidatePaths()) {
    if (!existsSync(candidate)) {
      continue;
    }
    try {
      const loaded: unknown = req(candidate);
      if (isNativeBinding(loaded)) {
        cachedNative = loaded;
        return cachedNative;
      }
    } catch {
      // Fall through to next candidate or WASM fallback.
    }
  }
  cachedNative = null;
  return null;
}

function loadWasmExports(): WasmExports | null {
  if (cachedWasm !== undefined) {
    return cachedWasm;
  }
  const wasmPath = resolve(PACKAGE_ROOT, "wasm", "vela_react_wasm.wasm");
  if (!existsSync(wasmPath)) {
    cachedWasm = null;
    return null;
  }
  try {
    const bytes = readFileSync(wasmPath);
    const mod = new WebAssembly.Module(bytes);
    const instance = new WebAssembly.Instance(mod, {});
    if (isWasmExports(instance.exports)) {
      cachedWasm = instance.exports;
      return cachedWasm;
    }
  } catch {
    // Fall back to TypeScript AST compiler.
  }
  cachedWasm = null;
  return null;
}

function parseDiagnostic(item: unknown): CompileDiagnostic | null {
  if (!isRecord(item)) {
    return null;
  }
  const level = item["level"];
  const code = item["code"];
  const message = item["message"];
  if (
    (level !== "info" && level !== "warning" && level !== "error") ||
    typeof code !== "string" ||
    typeof message !== "string"
  ) {
    return null;
  }
  return { level, code, message };
}

function parseStringArray(value: unknown): readonly string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") {
      return null;
    }
    out.push(entry);
  }
  return out;
}

function parseCompileResultJson(rawJson: string): CompileResult | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) {
    return null;
  }
  if (typeof parsed["error"] === "string") {
    throw new Error(parsed["error"]);
  }
  const code = parsed["code"];
  const rawDiagnostics = parsed["diagnostics"];
  const convertedHooks = parseStringArray(parsed["convertedHooks"]);
  const rewrittenImports = parseStringArray(parsed["rewrittenImports"]);
  if (
    typeof code !== "string" ||
    !Array.isArray(rawDiagnostics) ||
    convertedHooks === null ||
    rewrittenImports === null
  ) {
    return null;
  }
  const diagnostics: CompileDiagnostic[] = [];
  for (const item of rawDiagnostics) {
    const diag = parseDiagnostic(item);
    if (diag) {
      diagnostics.push(diag);
    }
  }
  return {
    code,
    diagnostics,
    convertedHooks,
    rewrittenImports,
  };
}

/** Compile using the native N-API Rust addon (`vela-react-napi`) if present. */
export function compileWithRustNative(
  sourceText: string,
  filename: string,
  runtimeImport: string,
  adapter: AdapterSchema,
): CompileResult | null {
  const binding = loadNativeBinding();
  if (!binding) {
    return null;
  }
  const rawJson = binding.compileReactToVelaJson(
    sourceText,
    filename,
    JSON.stringify(adapter),
    runtimeImport,
  );
  return parseCompileResultJson(rawJson);
}

/** Compile using the WebAssembly Rust module (`vela-react-wasm`) if present. */
export function compileWithRustWasm(
  sourceText: string,
  filename: string,
  runtimeImport: string,
  adapter: AdapterSchema,
): CompileResult | null {
  const wasm = loadWasmExports();
  if (!wasm) {
    return null;
  }
  const payload = JSON.stringify({
    sourceText,
    filename,
    adapterJson: JSON.stringify(adapter),
    runtimeImport,
  });
  const encoder = new TextEncoder();
  const inputBytes = encoder.encode(payload);
  const inPtr = wasm.vela_alloc(inputBytes.length);
  if (inPtr === 0) {
    return null;
  }
  try {
    new Uint8Array(wasm.memory.buffer, inPtr, inputBytes.length).set(inputBytes);
    const packed = wasm.vela_compile(inPtr, inputBytes.length);
    if (packed === 0n) {
      return null;
    }
    const outPtr = Number(packed >> 32n);
    const outLen = Number(packed & 0xffff_ffffn);
    try {
      const outBytes = new Uint8Array(wasm.memory.buffer, outPtr, outLen);
      const rawJson = new TextDecoder().decode(outBytes);
      return parseCompileResultJson(rawJson);
    } finally {
      wasm.vela_dealloc(outPtr, outLen);
    }
  } finally {
    wasm.vela_dealloc(inPtr, inputBytes.length);
  }
}

/** Compile using Rust (native `.node` first, then `.wasm` fallback), or `null` if unavailable. */
export function compileWithRust(
  sourceText: string,
  filename: string,
  runtimeImport: string,
  adapter: AdapterSchema,
): CompileResult | null {
  return (
    compileWithRustNative(sourceText, filename, runtimeImport, adapter) ??
    compileWithRustWasm(sourceText, filename, runtimeImport, adapter)
  );
}
