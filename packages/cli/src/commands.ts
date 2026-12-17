import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { compileShadcnComponent } from "@vela/shadcn-compiler";
import { generateComponentsJson, generateShadcnThemeCss, resolveRegistryTree } from "@vela/shadcn-registry";

export interface InitResult {
  readonly createdFiles: readonly string[];
}

/**
 * Initializes a Vela project for shadcn/ui compatibility (`components.json`, `src/styles/app.css`,
 * and `src/lib/utils.ts`).
 */
export function runInit(rootDir: string, options?: { readonly force?: boolean | undefined }): InitResult {
  const root = resolve(rootDir);
  const createdFiles: string[] = [];

  const writeIfMissing = (relPath: string, content: string): void => {
    const dest = join(root, relPath);
    if (existsSync(dest) && !options?.force) return;
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, content, "utf8");
    createdFiles.push(dest);
  };

  writeIfMissing("components.json", generateComponentsJson());
  writeIfMissing("src/styles/app.css", generateShadcnThemeCss());
  writeIfMissing("src/lib/utils.ts", `export { cn } from "@vela/shadcn-runtime";\n`);

  return { createdFiles };
}

export interface AddResult {
  readonly writtenFiles: readonly string[];
  readonly components: readonly string[];
}

/**
 * Fetches shadcn/ui registry items, compiles them to Vela TSX via `@vela/shadcn-compiler`,
 * and writes them into `<root>/src/components/`.
 */
export async function runAdd(
  rootDir: string,
  names: readonly string[],
  options?: {
    readonly force?: boolean | undefined;
    readonly registryUrl?: string | undefined;
    readonly runtimeImport?: string | undefined;
    readonly validateWithVela?: ((code: string, filename: string) => void) | undefined;
  },
): Promise<AddResult> {
  const root = resolve(rootDir);
  const items = await resolveRegistryTree(names, { registryUrl: options?.registryUrl });
  const writtenFiles: string[] = [];

  for (const item of items) {
    for (const file of item.files) {
      const cleanRelPath = file.path.replace(/^registry\/[^/]+\//, "");
      const dest = join(root, "src/components", cleanRelPath);
      if (existsSync(dest) && !options?.force) continue;
      const compiled = compileShadcnComponent(file.content, {
        filename: basename(file.path),
        runtimeImport: options?.runtimeImport,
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
    readonly validateWithVela?: ((code: string, filename: string) => void) | undefined;
  },
): string {
  const src = readFileSync(resolve(inputPath), "utf8");
  const result = compileShadcnComponent(src, {
    filename: basename(inputPath),
    runtimeImport: options?.runtimeImport,
    validateWithVela: options?.validateWithVela,
  });
  if (outPath) {
    const dest = resolve(outPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, result.code, "utf8");
  }
  return result.code;
}
