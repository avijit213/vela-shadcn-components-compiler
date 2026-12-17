/**
 * Single source file inside a shadcn/ui registry item.
 */
export interface RegistryFile {
  readonly path: string;
  readonly content: string;
  readonly type: "registry:ui" | "registry:lib" | "registry:style";
}

/**
 * Validated shadcn/ui registry item descriptor.
 */
export interface RegistryItem {
  readonly name: string;
  readonly type: "registry:ui" | "registry:lib" | "registry:style";
  readonly dependencies: readonly string[];
  readonly registryDependencies: readonly string[];
  readonly files: readonly RegistryFile[];
}

/**
 * Project-level `components.json` configuration for `vela-shadcn`.
 */
export interface ComponentsConfig {
  readonly style: "new-york" | "default";
  readonly tailwind: {
    readonly css: string;
    readonly baseColor: string;
    readonly cssVariables: boolean;
  };
  readonly aliases: {
    readonly components: string;
    readonly utils: string;
    readonly ui: string;
  };
}

/**
 * Parses and validates an untrusted JSON object as a {@link RegistryItem}.
 */
export function parseRegistryItem(raw: unknown): RegistryItem {
  if (typeof raw !== "object" || raw === null) {
    throw new TypeError("Invalid registry item: expected object.");
  }
  const name: unknown = Reflect.get(raw, "name");
  const filesRaw: unknown = Reflect.get(raw, "files");
  if (typeof name !== "string" || name.length === 0 || !Array.isArray(filesRaw)) {
    throw new TypeError("Invalid registry item: missing name or files.");
  }
  const files: RegistryFile[] = [];
  for (const f of filesRaw) {
    if (
      typeof f === "object" &&
      f !== null &&
      typeof Reflect.get(f, "path") === "string" &&
      typeof Reflect.get(f, "content") === "string"
    ) {
      files.push({
        path: String(Reflect.get(f, "path")),
        content: String(Reflect.get(f, "content")),
        type: "registry:ui",
      });
    }
  }
  const depsRaw: unknown = Reflect.get(raw, "dependencies");
  const regDepsRaw: unknown = Reflect.get(raw, "registryDependencies");
  return {
    name,
    type: "registry:ui",
    dependencies: Array.isArray(depsRaw)
      ? depsRaw.filter((d: unknown): d is string => typeof d === "string")
      : [],
    registryDependencies: Array.isArray(regDepsRaw)
      ? regDepsRaw.filter((d: unknown): d is string => typeof d === "string")
      : [],
    files,
  };
}
