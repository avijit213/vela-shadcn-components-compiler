import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { compileShadcnComponent, compileWithRustNative, compileWithRustWasm } from "@vela/shadcn-compiler";
import {
  type BuildRegistryResult,
  buildStaticRegistry,
  generateComponentsJson,
  generateShadcnThemeCss,
  resolveRegistryTree,
  type ScaffoldLibraryResult,
  scaffoldComponentLibrary,
  THEME_PRESETS,
  type ThemePresetName,
} from "@vela/shadcn-registry";
import {
  type AdapterSchema,
  getBuiltinAdapter,
  SHADCN_ADAPTER_SCHEMA,
  validateAdapterSchema,
} from "@vela/shadcn-schema";

export interface InitResult {
  readonly createdFiles: readonly string[];
}

export interface AddResult {
  readonly writtenFiles: readonly string[];
  readonly components: readonly string[];
}

/** Resolves an adapter preset name (`shadcn`, `headlessui`, `react-aria`) or JSON file path. */
export function resolveAdapterOption(adapterOrPath?: string | AdapterSchema): AdapterSchema {
  if (!adapterOrPath) return SHADCN_ADAPTER_SCHEMA;
  if (typeof adapterOrPath !== "string") return validateAdapterSchema(adapterOrPath);
  const builtin = getBuiltinAdapter(adapterOrPath);
  if (builtin) return builtin;
  const raw: unknown = JSON.parse(readFileSync(resolve(adapterOrPath), "utf8"));
  return validateAdapterSchema(raw);
}

/**
 * Initializes `components.json`, `src/lib/utils.ts`, and `src/styles/app.css` in a Vela project.
 */
export function runInit(rootDir: string, options?: { readonly force?: boolean | undefined }): InitResult {
  const root = resolve(rootDir);
  const files: ReadonlyArray<readonly [string, string]> = [
    ["components.json", generateComponentsJson()],
    ["src/lib/utils.ts", 'export { cn } from "@vela/shadcn-runtime";\n'],
    ["src/styles/app.css", generateShadcnThemeCss()],
  ];

  const createdFiles: string[] = [];
  for (const [rel, content] of files) {
    const abs = join(root, rel);
    if (existsSync(abs) && !options?.force) continue;
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content, "utf8");
    createdFiles.push(abs);
  }
  return { createdFiles };
}

/**
 * Installs one or more components from the registry (using the active adapter's registry URL),
 * compiles each file into Vela TSX, and writes them under `src/components/`.
 */
export async function runAdd(
  rootDir: string,
  names: readonly string[],
  options?: {
    readonly force?: boolean | undefined;
    readonly registryUrl?: string | undefined;
    readonly runtimeImport?: string | undefined;
    readonly adapter?: string | AdapterSchema | undefined;
    readonly validateWithVela?: ((code: string, filename: string) => void) | undefined;
  },
): Promise<AddResult> {
  const root = resolve(rootDir);
  const adapter = resolveAdapterOption(options?.adapter);
  const items = await resolveRegistryTree(names, {
    registryUrl: options?.registryUrl ?? adapter.registry.defaultUrl,
  });
  const writtenFiles: string[] = [];
  const stripRegex = adapter.registry.stripPathPrefix ? new RegExp(adapter.registry.stripPathPrefix) : null;

  for (const item of items) {
    for (const file of item.files) {
      const cleanRelPath = stripRegex ? file.path.replace(stripRegex, "") : file.path;
      const dest = join(root, "src/components", cleanRelPath);
      if (existsSync(dest) && !options?.force) continue;
      const compiled = compileShadcnComponent(file.content, {
        filename: basename(file.path),
        adapter,
        runtimeImport: options?.runtimeImport ?? adapter.runtimePackage,
        validateWithVela: options?.validateWithVela,
      });
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, compiled.code, "utf8");
      writtenFiles.push(dest);
    }
  }

  return { writtenFiles, components: items.map((i) => i.name) };
}

/**
 * Compiles a local React/shadcn TSX file into Vela TSX.
 */
export function runCompileFile(
  inputPath: string,
  outPath?: string,
  options?: {
    readonly runtimeImport?: string | undefined;
    readonly adapter?: string | AdapterSchema | undefined;
    readonly validateWithVela?: ((code: string, filename: string) => void) | undefined;
  },
): string {
  const adapter = resolveAdapterOption(options?.adapter);
  const src = readFileSync(resolve(inputPath), "utf8");
  const result = compileShadcnComponent(src, {
    filename: basename(inputPath),
    adapter,
    runtimeImport: options?.runtimeImport ?? adapter.runtimePackage,
    validateWithVela: options?.validateWithVela,
  });
  if (outPath) {
    const dest = resolve(outPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, result.code, "utf8");
  }
  return result.code;
}

/**
 * Validates an adapter schema JSON file or built-in preset name.
 */
export function runValidateSchema(schemaOrName: string): AdapterSchema {
  return resolveAdapterOption(schemaOrName);
}

/**
 * Tests an adapter schema by compiling a sample React TSX snippet and verifying zero React imports remain.
 */
export function runTestSchema(
  schemaOrName: string,
  sampleSource?: string,
): {
  readonly adapter: AdapterSchema;
  readonly code: string;
  readonly errors: readonly string[];
} {
  const adapter = resolveAdapterOption(schemaOrName);
  const sample =
    sampleSource ??
    `import * as React from "${adapter.imports.reactPackage}";\nexport function Demo({ className }: React.HTMLAttributes<HTMLDivElement>) {\n  const [open, setOpen] = React.useState(false);\n  return <div className={className} onClick={() => setOpen(!open)}>{String(open)}</div>;\n}\n`;
  const result = compileShadcnComponent(sample, { filename: "AdapterSmoke.tsx", adapter });
  const errors: string[] = [];
  if (result.code.includes(`from "${adapter.imports.reactPackage}"`)) {
    errors.push(`Compiled output still imports "${adapter.imports.reactPackage}".`);
  }
  for (const diag of result.diagnostics) {
    if (diag.level === "error") errors.push(`${diag.code}: ${diag.message}`);
  }
  return { adapter, code: result.code, errors };
}

/** Scaffolds a standalone Vela UI component library package. */
export function runCreateLib(
  targetDir: string,
  options?: { readonly name?: string | undefined; readonly force?: boolean | undefined },
): ScaffoldLibraryResult {
  return scaffoldComponentLibrary(targetDir, options);
}

/** Builds static shadcn-compatible `<name>.json` registry items from `src/components/`. */
export function runBuildRegistry(rootDir: string): BuildRegistryResult {
  return buildStaticRegistry(rootDir);
}

/** Updates `src/styles/app.css` with a preset Tailwind v4 `@theme inline` palette. */
export function runTheme(rootDir: string, preset: string): string {
  if (!(preset in THEME_PRESETS)) {
    throw new Error(
      `Unknown theme preset "${preset}". Available: ${Object.keys(THEME_PRESETS).join(", ")}`,
    );
  }
  const dest = join(resolve(rootDir), "src/styles/app.css");
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, generateShadcnThemeCss(preset as ThemePresetName), "utf8");
  return dest;
}

export interface DiffEntry {
  readonly path: string;
  readonly status: "unchanged" | "modified" | "missing";
}

/** Compares local compiled components against upstream/adapter registry output. */
export async function runDiff(
  rootDir: string,
  names: readonly string[],
  options?: {
    readonly registryUrl?: string | undefined;
    readonly adapter?: string | AdapterSchema | undefined;
  },
): Promise<readonly DiffEntry[]> {
  const root = resolve(rootDir);
  const adapter = resolveAdapterOption(options?.adapter);
  const items = await resolveRegistryTree(names, {
    registryUrl: options?.registryUrl ?? adapter.registry.defaultUrl,
  });
  const stripRegex = adapter.registry.stripPathPrefix ? new RegExp(adapter.registry.stripPathPrefix) : null;
  const entries: DiffEntry[] = [];

  for (const item of items) {
    for (const file of item.files) {
      const cleanRel = stripRegex ? file.path.replace(stripRegex, "") : file.path;
      const dest = join(root, "src/components", cleanRel);
      if (!existsSync(dest)) {
        entries.push({ path: dest, status: "missing" });
        continue;
      }
      const compiled = compileShadcnComponent(file.content, {
        filename: basename(file.path),
        adapter,
        runtimeImport: adapter.runtimePackage,
      });
      const current = readFileSync(dest, "utf8");
      entries.push({
        path: dest,
        status: current.trim() === compiled.code.trim() ? "unchanged" : "modified",
      });
    }
  }
  return entries;
}

/** Re-compiles and updates installed components from the registry. */
export async function runUpdate(
  rootDir: string,
  names: readonly string[],
  options?: {
    readonly registryUrl?: string | undefined;
    readonly adapter?: string | AdapterSchema | undefined;
  },
): Promise<AddResult> {
  return runAdd(rootDir, names, { ...options, force: true });
}

export interface AuditIssue {
  readonly file: string;
  readonly line: number;
  readonly specifier: string;
  readonly message: string;
}

export interface AuditReport {
  readonly scannedFiles: number;
  readonly issues: readonly AuditIssue[];
  readonly clean: boolean;
}

export interface DoctorReport {
  readonly ok: boolean;
  readonly rustBackend: "native" | "wasm" | "ts-fallback";
  readonly hasComponentsJson: boolean;
  readonly audit: AuditReport;
}

const UNSUPPORTED_IMPORT_PATTERNS: readonly RegExp[] = [
  /^react$/,
  /^react-dom(?:\/.*)?$/,
  /^@radix-ui\/react-/,
  /^@headlessui\/react$/,
  /^react-aria-components$/,
  /^lucide-react$/,
];

function collectSourceFiles(dir: string, out: string[]): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, out);
    } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
      out.push(full);
    }
  }
}

/** Scans a project directory for uncompiled React or third-party UI imports before runtime. */
export function runAudit(rootDir: string): AuditReport {
  const root = resolve(rootDir);
  const srcDir = existsSync(join(root, "src")) ? join(root, "src") : root;
  const files: string[] = [];
  collectSourceFiles(srcDir, files);

  const issues: AuditIssue[] = [];
  const importRegex = /^\s*import\s+(?:type\s+)?(?:[^"']*?\s+from\s+)?["']([^"']+)["']/;

  for (const file of files) {
    const lines = readFileSync(file, "utf8").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? "";
      const match = importRegex.exec(line);
      if (!match?.[1]) continue;
      const spec = match[1];
      if (UNSUPPORTED_IMPORT_PATTERNS.some((re) => re.test(spec))) {
        issues.push({
          file,
          line: i + 1,
          specifier: spec,
          message: `Uncompiled React dependency "${spec}" — run "vela-shadcn compile" or enable velaShadcnPlugin().`,
        });
      }
    }
  }

  return {
    scannedFiles: files.length,
    issues,
    clean: issues.length === 0,
  };
}

/** Verifies Rust compiler availability, project setup, and dependency cleanliness. */
export function runDoctor(rootDir: string): DoctorReport {
  const root = resolve(rootDir);
  const probeSource =
    'import { useState } from "react"; export function Probe() { const [v, setV] = useState(0); return <div>{v}</div>; }';
  const nativeOk =
    compileWithRustNative(
      probeSource,
      "Probe.tsx",
      SHADCN_ADAPTER_SCHEMA.runtimePackage,
      SHADCN_ADAPTER_SCHEMA,
    ) !== null;
  const wasmOk =
    !nativeOk &&
    compileWithRustWasm(
      probeSource,
      "Probe.tsx",
      SHADCN_ADAPTER_SCHEMA.runtimePackage,
      SHADCN_ADAPTER_SCHEMA,
    ) !== null;
  const rustBackend: DoctorReport["rustBackend"] = nativeOk ? "native" : wasmOk ? "wasm" : "ts-fallback";
  const hasComponentsJson = existsSync(join(root, "components.json"));
  const audit = runAudit(root);

  return {
    ok: audit.clean,
    rustBackend,
    hasComponentsJson,
    audit,
  };
}
