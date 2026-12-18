import type {
  AdapterSchema,
  AdapterSchemaOverride,
  IconPackageMapping,
  NamespacePackageMapping,
} from "./types.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(obj: Record<string, unknown>, key: string, ctx: string): string {
  const val = obj[key];
  if (typeof val !== "string" || val.length === 0) {
    throw new Error(`Invalid AdapterSchema at "${ctx}.${key}": expected non-empty string.`);
  }
  return val;
}

function readStringArray(obj: Record<string, unknown>, key: string, ctx: string): readonly string[] {
  const val = obj[key];
  if (!Array.isArray(val) || !val.every((v) => typeof v === "string")) {
    throw new Error(`Invalid AdapterSchema at "${ctx}.${key}": expected string[].`);
  }
  return val;
}

function readStringMap(
  obj: Record<string, unknown>,
  key: string,
  ctx: string,
): Readonly<Record<string, string>> {
  const val = obj[key];
  if (!isRecord(val)) {
    throw new Error(`Invalid AdapterSchema at "${ctx}.${key}": expected object<string, string>.`);
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(val)) {
    if (typeof v !== "string") {
      throw new Error(`Invalid AdapterSchema at "${ctx}.${key}.${k}": expected string.`);
    }
    out[k] = v;
  }
  return out;
}

function readNamespacePackages(
  obj: Record<string, unknown>,
  ctx: string,
): Readonly<Record<string, NamespacePackageMapping>> {
  const val = obj["namespacePackages"];
  if (!isRecord(val)) {
    throw new Error(`Invalid AdapterSchema at "${ctx}.namespacePackages": expected object.`);
  }
  const out: Record<string, NamespacePackageMapping> = {};
  for (const [pkg, raw] of Object.entries(val)) {
    if (!isRecord(raw)) {
      throw new Error(`Invalid AdapterSchema at "${ctx}.namespacePackages.${pkg}": expected object.`);
    }
    const intrinsic = raw["intrinsicSubparts"];
    if (
      intrinsic !== undefined &&
      (!Array.isArray(intrinsic) || !intrinsic.every((v) => typeof v === "string"))
    ) {
      throw new Error(
        `Invalid AdapterSchema at "${ctx}.namespacePackages.${pkg}.intrinsicSubparts": expected string[].`,
      );
    }
    out[pkg] = {
      prefix: readString(raw, "prefix", `${ctx}.namespacePackages.${pkg}`),
      exports: readStringArray(raw, "exports", `${ctx}.namespacePackages.${pkg}`),
      intrinsicSubparts: intrinsic,
    };
  }
  return out;
}

function readIconPackages(
  obj: Record<string, unknown>,
  ctx: string,
): Readonly<Record<string, IconPackageMapping>> {
  const val = obj["iconPackages"];
  if (!isRecord(val)) {
    throw new Error(`Invalid AdapterSchema at "${ctx}.iconPackages": expected object.`);
  }
  const out: Record<string, IconPackageMapping> = {};
  for (const [pkg, raw] of Object.entries(val)) {
    if (!isRecord(raw)) {
      throw new Error(`Invalid AdapterSchema at "${ctx}.iconPackages.${pkg}": expected object.`);
    }
    out[pkg] = {
      map: readStringMap(raw, "map", `${ctx}.iconPackages.${pkg}`),
      fallback: readString(raw, "fallback", `${ctx}.iconPackages.${pkg}`),
    };
  }
  return out;
}

/**
 * Validates an unknown JSON/object value against {@link AdapterSchema}.
 * Throws a descriptive error if any required section or field is invalid.
 */
export function validateAdapterSchema(input: unknown): AdapterSchema {
  if (!isRecord(input)) {
    throw new Error("Invalid AdapterSchema: root must be an object.");
  }
  const importsRaw = input["imports"];
  const hooksRaw = input["hooks"];
  const jsxRaw = input["jsx"];
  const typesRaw = input["types"];
  const registryRaw = input["registry"];

  if (
    !isRecord(importsRaw) ||
    !isRecord(hooksRaw) ||
    !isRecord(jsxRaw) ||
    !isRecord(typesRaw) ||
    !isRecord(registryRaw)
  ) {
    throw new Error(
      "Invalid AdapterSchema: missing required top-level section (imports, hooks, jsx, types, registry).",
    );
  }

  const polyRaw = jsxRaw["polymorphic"];
  if (!isRecord(polyRaw)) {
    throw new Error('Invalid AdapterSchema at "jsx.polymorphic": expected object.');
  }

  const stripPathPrefix = registryRaw["stripPathPrefix"];
  if (stripPathPrefix !== undefined && typeof stripPathPrefix !== "string") {
    throw new Error('Invalid AdapterSchema at "registry.stripPathPrefix": expected string.');
  }

  return {
    name: readString(input, "name", "root"),
    version: readString(input, "version", "root"),
    runtimePackage: readString(input, "runtimePackage", "root"),
    imports: {
      reactPackage: readString(importsRaw, "reactPackage", "imports"),
      namespacePackages: readNamespacePackages(importsRaw, "imports"),
      namespacePrefixes: readStringArray(importsRaw, "namespacePrefixes", "imports"),
      iconPackages: readIconPackages(importsRaw, "imports"),
      utilsSpecifiers: readStringArray(importsRaw, "utilsSpecifiers", "imports"),
      utilsSuffix: readString(importsRaw, "utilsSuffix", "imports"),
      unsupportedPackages: readStringArray(importsRaw, "unsupportedPackages", "imports"),
    },
    hooks: {
      state: readString(hooksRaw, "state", "hooks"),
      memo: readString(hooksRaw, "memo", "hooks"),
      mount: readString(hooksRaw, "mount", "hooks"),
      effect: readString(hooksRaw, "effect", "hooks"),
      stableId: readString(hooksRaw, "stableId", "hooks"),
      contextCreate: readString(hooksRaw, "contextCreate", "hooks"),
      contextRead: readString(hooksRaw, "contextRead", "hooks"),
    },
    jsx: {
      attributes: readStringMap(jsxRaw, "attributes", "jsx"),
      polymorphic: {
        prop: readString(polyRaw, "prop", "jsx.polymorphic"),
        slot: readString(polyRaw, "slot", "jsx.polymorphic"),
        intrinsicWrapper: readString(polyRaw, "intrinsicWrapper", "jsx.polymorphic"),
      },
    },
    types: {
      htmlAttributes: readStringMap(typesRaw, "htmlAttributes", "types"),
      componentPropsNames: readStringArray(typesRaw, "componentPropsNames", "types"),
      reactNodeTarget: readString(typesRaw, "reactNodeTarget", "types"),
      elementRefTarget: readString(typesRaw, "elementRefTarget", "types"),
    },
    registry: {
      defaultUrl: readString(registryRaw, "defaultUrl", "registry"),
      stripPathPrefix,
    },
  };
}

/** Identity helper providing TypeScript type checking for adapter definitions. */
export function defineAdapter(schema: AdapterSchema): AdapterSchema {
  return validateAdapterSchema(schema);
}

/** Deep-merges a base {@link AdapterSchema} with an {@link AdapterSchemaOverride}. */
export function mergeAdapters(base: AdapterSchema, override: AdapterSchemaOverride): AdapterSchema {
  return {
    name: override.name ?? base.name,
    version: override.version ?? base.version,
    runtimePackage: override.runtimePackage ?? base.runtimePackage,
    extends: base.extends,
    imports: {
      reactPackage: override.imports?.reactPackage ?? base.imports.reactPackage,
      namespacePackages: {
        ...base.imports.namespacePackages,
        ...(override.imports?.namespacePackages ?? {}),
      },
      namespacePrefixes: override.imports?.namespacePrefixes ?? base.imports.namespacePrefixes,
      iconPackages: {
        ...base.imports.iconPackages,
        ...(override.imports?.iconPackages ?? {}),
      },
      utilsSpecifiers: override.imports?.utilsSpecifiers ?? base.imports.utilsSpecifiers,
      utilsSuffix: override.imports?.utilsSuffix ?? base.imports.utilsSuffix,
      unsupportedPackages: override.imports?.unsupportedPackages ?? base.imports.unsupportedPackages,
    },
    hooks: { ...base.hooks, ...(override.hooks ?? {}) },
    jsx: {
      attributes: { ...base.jsx.attributes, ...(override.jsx?.attributes ?? {}) },
      polymorphic: override.jsx?.polymorphic ?? base.jsx.polymorphic,
    },
    types: {
      ...base.types,
      ...(override.types ?? {}),
      htmlAttributes: { ...base.types.htmlAttributes, ...(override.types?.htmlAttributes ?? {}) },
    },
    registry: { ...base.registry, ...(override.registry ?? {}) },
  };
}

/**
 * Resolves a `<Namespace>.<Prop>` member expression using a {@link NamespacePackageMapping}.
 */
export function resolveNamespaceMember(
  mapping: NamespacePackageMapping | undefined,
  prop: string,
): { symbol: string; isIntrinsic: boolean } {
  if (mapping) {
    if (prop === "Root") return { symbol: mapping.prefix, isIntrinsic: false };
    if (prop === "Provider" && mapping.prefix === "Tooltip") {
      return { symbol: "TooltipProvider", isIntrinsic: false };
    }
    const prefixed = `${mapping.prefix}${prop}`;
    if (mapping.exports.includes(prefixed)) {
      return { symbol: prefixed, isIntrinsic: false };
    }
    if (mapping.exports.includes(prop)) {
      return { symbol: prop, isIntrinsic: false };
    }
    if (mapping.intrinsicSubparts?.includes(prop)) {
      return { symbol: "span", isIntrinsic: true };
    }
  }
  if (prop === "Indicator" || prop === "Thumb" || prop === "Track" || prop === "Range") {
    return { symbol: "span", isIntrinsic: true };
  }
  return { symbol: "div", isIntrinsic: true };
}
