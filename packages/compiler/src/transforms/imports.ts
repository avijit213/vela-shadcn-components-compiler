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

const RADIX_SPECIFIER_MAP: Readonly<Record<string, readonly string[]>> = {
  "@radix-ui/react-dialog": [
    "Dialog",
    "DialogTrigger",
    "DialogContent",
    "DialogHeader",
    "DialogTitle",
    "DialogDescription",
    "DialogClose",
  ],
  "@radix-ui/react-tabs": ["Tabs", "TabsList", "TabsTrigger", "TabsContent"],
  "@radix-ui/react-accordion": ["Accordion", "AccordionItem", "AccordionTrigger", "AccordionContent"],
  "@radix-ui/react-select": ["Select", "SelectTrigger", "SelectValue", "SelectContent", "SelectItem"],
  "@radix-ui/react-popover": ["Popover", "PopoverTrigger", "PopoverContent"],
  "@radix-ui/react-slot": ["Slot"],
};

const LUCIDE_ICON_MAP: Readonly<Record<string, string>> = {
  X: "XIcon",
  XIcon: "XIcon",
  Check: "CheckIcon",
  CheckIcon: "CheckIcon",
  ChevronDown: "ChevronDownIcon",
  ChevronDownIcon: "ChevronDownIcon",
  Search: "SearchIcon",
  SearchIcon: "SearchIcon",
};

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
      else if (name === "useEffect") {
        plan.velaImports.add("effect");
        plan.velaImports.add("onMount");
      } else if (name === "createContext") plan.velaImports.add("createContext");
      else if (name === "useContext") plan.velaImports.add("useContext");
      else if (name === "useId") plan.velaUiImports.add("useStableId");
      else if (name === "ReactNode") {
        plan.velaTypeImports.add("Child");
      } else if (name === "ComponentProps" || name === "ComponentPropsWithoutRef") {
        plan.runtimeTypeImports.add("ComponentProps");
      }
    }
    return true;
  }

  if (specifier in RADIX_SPECIFIER_MAP || specifier.startsWith("@base-ui/react")) {
    plan.rewrittenSpecifiers.push(specifier);
    const allowed = RADIX_SPECIFIER_MAP[specifier];
    if (namespaceAlias !== null && allowed) {
      for (const sym of allowed) plan.runtimeImports.add(sym);
      plan.radixAliases.set(namespaceAlias, specifier);
    }
    for (const name of namedSpecifiers) {
      if (name === "Root") {
        if (specifier.includes("dialog")) plan.runtimeImports.add("Dialog");
        else if (specifier.includes("tabs")) plan.runtimeImports.add("Tabs");
        else if (specifier.includes("accordion")) plan.runtimeImports.add("Accordion");
        else if (specifier.includes("select")) plan.runtimeImports.add("Select");
        else if (specifier.includes("popover")) plan.runtimeImports.add("Popover");
      } else if (name === "Slot") {
        plan.runtimeImports.add("Slot");
      } else {
        plan.runtimeImports.add(name);
      }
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

  return false;
}
