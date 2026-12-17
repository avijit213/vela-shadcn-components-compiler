import type { CompileDiagnostic } from "../types.ts";
import { LUCIDE_ICON_MAP, RADIX_PREFIX_MAP, RADIX_SPECIFIER_MAP } from "./maps.ts";

export { resolveRadixMemberName } from "./maps.ts";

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

/**
 * Analyzes an import declaration's module specifier and named bindings, mapping React, Radix UI,
 * Base UI, Lucide icons, and `@/lib/utils` into Vela + `@vela/shadcn-runtime` imports.
 */
export function collectImportRewrite(
  specifier: string,
  namedSpecifiers: readonly string[],
  namespaceAlias: string | null,
  plan: ImportRewritePlan,
): boolean {
  if (specifier === "react") {
    plan.rewrittenSpecifiers.push("react");
    for (const name of namedSpecifiers) {
      if (name === "useState") plan.velaImports.add("signal");
      else if (name === "useMemo") plan.velaImports.add("computed");
      else if (name === "useEffect" || name === "useLayoutEffect") {
        plan.velaImports.add("effect");
        plan.velaImports.add("onMount");
      } else if (name === "createContext") plan.velaImports.add("createContext");
      else if (name === "useContext") plan.velaImports.add("useContext");
      else if (name === "useId") plan.velaUiImports.add("useStableId");
      else if (name === "ReactNode") plan.velaTypeImports.add("Child");
      else if (name === "ComponentProps" || name === "ComponentPropsWithoutRef") {
        plan.runtimeTypeImports.add("ComponentProps");
      }
    }
    return true;
  }

  if (
    specifier in RADIX_SPECIFIER_MAP ||
    specifier.startsWith("@radix-ui/react-") ||
    specifier.startsWith("@base-ui/react")
  ) {
    plan.rewrittenSpecifiers.push(specifier);
    const prefix = RADIX_PREFIX_MAP[specifier];
    if (namespaceAlias !== null) {
      plan.radixAliases.set(namespaceAlias, specifier);
    }
    for (const name of namedSpecifiers) {
      if (name === "Root" && prefix) plan.runtimeImports.add(prefix);
      else if (name === "Slot") plan.runtimeImports.add("Slot");
      else plan.runtimeImports.add(name);
    }
    return true;
  }

  if (specifier === "lucide-react") {
    plan.rewrittenSpecifiers.push("lucide-react");
    for (const name of namedSpecifiers) {
      const mapped = LUCIDE_ICON_MAP[name];
      if (mapped) {
        plan.runtimeImports.add(mapped);
        plan.lucideRenames.set(name, mapped);
      } else {
        plan.diagnostics.push({
          level: "warning",
          code: "SHADCN_W001",
          message: `Unmapped lucide-react icon "${name}" mapped to XIcon fallback.`,
        });
        plan.runtimeImports.add("XIcon");
        plan.lucideRenames.set(name, "XIcon");
      }
    }
    return true;
  }

  if (specifier === "cn" || specifier === "@/lib/utils" || specifier.endsWith("/lib/utils")) {
    plan.rewrittenSpecifiers.push(specifier);
    for (const name of namedSpecifiers) {
      if (name === "cn") plan.runtimeImports.add("cn");
    }
    return true;
  }

  if (specifier.startsWith("react-dom")) {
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
