import { type AdapterSchema, resolveNamespaceMember } from "@vela/shadcn-schema";
import type { CompileDiagnostic } from "../types.ts";

export interface ImportRewritePlan {
  readonly velaImports: Set<string>;
  readonly velaTypeImports: Set<string>;
  readonly velaUiImports: Set<string>;
  readonly runtimeImports: Set<string>;
  readonly runtimeTypeImports: Set<string>;
  readonly passthroughImports: string[];
  readonly rewrittenSpecifiers: string[];
  readonly diagnostics: CompileDiagnostic[];
  readonly lucideRenames: Map<string, string>;
  readonly radixAliases: Map<string, string>;
}

/** Resolves a `<Namespace>.<Prop>` member expression against the active {@link AdapterSchema}. */
export function resolveAdapterMemberName(
  adapter: AdapterSchema,
  specifier: string,
  prop: string,
): { symbol: string; isIntrinsic: boolean } {
  return resolveNamespaceMember(adapter.imports.namespacePackages[specifier], prop);
}

/**
 * Analyzes an import declaration's module specifier and named bindings against `adapter`,
 * mapping source framework/library imports into Vela + runtime imports.
 */
export function collectImportRewrite(
  specifier: string,
  namedSpecifiers: readonly string[],
  namespaceAlias: string | null,
  plan: ImportRewritePlan,
  adapter: AdapterSchema,
): boolean {
  const { imports, hooks, types } = adapter;

  if (specifier === imports.reactPackage) {
    plan.rewrittenSpecifiers.push(specifier);
    for (const name of namedSpecifiers) {
      if (name === "useState") plan.velaImports.add(hooks.state);
      else if (name === "useMemo") plan.velaImports.add(hooks.memo);
      else if (name === "useEffect" || name === "useLayoutEffect") {
        plan.velaImports.add(hooks.effect);
        plan.velaImports.add(hooks.mount);
      } else if (name === "createContext") plan.velaImports.add(hooks.contextCreate);
      else if (name === "useContext") plan.velaImports.add(hooks.contextRead);
      else if (name === "useId") plan.velaUiImports.add(hooks.stableId);
      else if (name === "ReactNode") plan.velaTypeImports.add(types.reactNodeTarget);
      else if (types.componentPropsNames.includes(name)) {
        plan.runtimeTypeImports.add("ComponentProps");
      }
    }
    return true;
  }

  const isNamespacePkg =
    specifier in imports.namespacePackages ||
    imports.namespacePrefixes.some((prefix) => specifier.startsWith(prefix));
  if (isNamespacePkg) {
    plan.rewrittenSpecifiers.push(specifier);
    const pkgMapping = imports.namespacePackages[specifier];
    if (namespaceAlias !== null) {
      plan.radixAliases.set(namespaceAlias, specifier);
    }
    for (const name of namedSpecifiers) {
      if (name === "Root" && pkgMapping) plan.runtimeImports.add(pkgMapping.prefix);
      else if (name === "Slot") plan.runtimeImports.add(adapter.jsx.polymorphic.slot);
      else plan.runtimeImports.add(name);
    }
    return true;
  }

  const iconMapping = imports.iconPackages[specifier];
  if (iconMapping) {
    plan.rewrittenSpecifiers.push(specifier);
    for (const name of namedSpecifiers) {
      const mapped = iconMapping.map[name];
      if (mapped) {
        plan.runtimeImports.add(mapped);
        plan.lucideRenames.set(name, mapped);
      } else {
        plan.diagnostics.push({
          level: "warning",
          code: "SHADCN_W001",
          message: `Unmapped icon "${name}" from "${specifier}" mapped to ${iconMapping.fallback} fallback.`,
        });
        plan.runtimeImports.add(iconMapping.fallback);
        plan.lucideRenames.set(name, iconMapping.fallback);
      }
    }
    return true;
  }

  if (imports.utilsSpecifiers.includes(specifier) || specifier.endsWith(imports.utilsSuffix)) {
    plan.rewrittenSpecifiers.push(specifier);
    for (const name of namedSpecifiers) {
      if (name === "cn") plan.runtimeImports.add("cn");
    }
    return true;
  }

  if (imports.unsupportedPackages.some((pkg) => specifier.startsWith(pkg))) {
    plan.rewrittenSpecifiers.push(specifier);
    plan.diagnostics.push({
      level: "error",
      code: "SHADCN_E001",
      message: `Unsupported React DOM import "${specifier}" — use Vela's <Portal> or DOM primitives instead.`,
    });
    return true;
  }

  plan.passthroughImports.push(specifier);
  return false;
}
