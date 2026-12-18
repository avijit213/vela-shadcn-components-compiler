import { type AdapterSchema, SHADCN_ADAPTER_SCHEMA } from "@vela/shadcn-schema";
import { compileShadcnComponent } from "./compile.ts";

export interface VelaShadcnPluginOptions {
  readonly include?: RegExp | undefined;
  readonly adapter?: AdapterSchema | undefined;
  readonly runtimeImport?: string | undefined;
}

const DEFAULT_INCLUDE = /\/components\/ui\/.*\.[jt]sx$/;

function needsCompile(code: string, adapter: AdapterSchema): boolean {
  if (
    code.includes(`from "${adapter.imports.reactPackage}"`) ||
    code.includes(`from '${adapter.imports.reactPackage}'`)
  ) {
    return true;
  }
  for (const prefix of adapter.imports.namespacePrefixes) {
    if (code.includes(prefix)) return true;
  }
  for (const iconPkg of Object.keys(adapter.imports.iconPackages)) {
    if (code.includes(iconPkg)) return true;
  }
  return false;
}

/**
 * Vite plugin that compiles React/shadcn/HeadlessUI/React-Aria TSX files on import
 * before Vela's JSX compiler runs.
 */
export function velaShadcnPlugin(options?: VelaShadcnPluginOptions): {
  readonly name: string;
  readonly enforce: "pre";
  transform(code: string, id: string): { code: string; map: null } | null;
} {
  const include = options?.include ?? DEFAULT_INCLUDE;
  const adapter = options?.adapter ?? SHADCN_ADAPTER_SCHEMA;

  return {
    name: "vela-shadcn-compiler",
    enforce: "pre",
    transform(code: string, id: string) {
      if (!include.test(id)) return null;
      if (!needsCompile(code, adapter)) return null;
      const compiled = compileShadcnComponent(code, {
        filename: id,
        adapter,
        runtimeImport: options?.runtimeImport,
      });
      return { code: compiled.code, map: null };
    },
  };
}
