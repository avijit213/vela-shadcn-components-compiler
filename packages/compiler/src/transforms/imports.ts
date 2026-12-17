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

export const RADIX_PREFIX_MAP: Readonly<Record<string, string>> = {
  "@radix-ui/react-dialog": "Dialog",
  "@radix-ui/react-tabs": "Tabs",
  "@radix-ui/react-accordion": "Accordion",
  "@radix-ui/react-select": "Select",
  "@radix-ui/react-popover": "Popover",
  "@radix-ui/react-slot": "Slot",
  "@radix-ui/react-label": "Label",
  "@radix-ui/react-separator": "Separator",
  "@radix-ui/react-progress": "Progress",
  "@radix-ui/react-aspect-ratio": "AspectRatio",
  "@radix-ui/react-avatar": "Avatar",
  "@radix-ui/react-switch": "Switch",
  "@radix-ui/react-checkbox": "Checkbox",
  "@radix-ui/react-radio-group": "RadioGroup",
  "@radix-ui/react-slider": "Slider",
  "@radix-ui/react-toggle": "Toggle",
  "@radix-ui/react-toggle-group": "ToggleGroup",
  "@radix-ui/react-collapsible": "Collapsible",
  "@radix-ui/react-scroll-area": "ScrollArea",
  "@radix-ui/react-tooltip": "Tooltip",
  "@radix-ui/react-hover-card": "HoverCard",
  "@radix-ui/react-alert-dialog": "AlertDialog",
  "@radix-ui/react-dropdown-menu": "DropdownMenu",
  "@radix-ui/react-context-menu": "ContextMenu",
  "@radix-ui/react-menubar": "Menubar",
  "@radix-ui/react-navigation-menu": "NavigationMenu",
};

export const RADIX_SPECIFIER_MAP: Readonly<Record<string, readonly string[]>> = {
  "@radix-ui/react-dialog": [
    "Dialog",
    "DialogTrigger",
    "DialogPortal",
    "DialogOverlay",
    "DialogContent",
    "DialogHeader",
    "DialogFooter",
    "DialogTitle",
    "DialogDescription",
    "DialogClose",
  ],
  "@radix-ui/react-tabs": ["Tabs", "TabsList", "TabsTrigger", "TabsContent"],
  "@radix-ui/react-accordion": ["Accordion", "AccordionItem", "AccordionTrigger", "AccordionContent"],
  "@radix-ui/react-select": [
    "Select",
    "SelectGroup",
    "SelectValue",
    "SelectTrigger",
    "SelectContent",
    "SelectLabel",
    "SelectItem",
    "SelectSeparator",
    "SelectScrollUpButton",
    "SelectScrollDownButton",
  ],
  "@radix-ui/react-popover": ["Popover", "PopoverTrigger", "PopoverContent"],
  "@radix-ui/react-slot": ["Slot"],
  "@radix-ui/react-label": ["Label"],
  "@radix-ui/react-separator": ["Separator"],
  "@radix-ui/react-progress": ["Progress"],
  "@radix-ui/react-aspect-ratio": ["AspectRatio"],
  "@radix-ui/react-avatar": ["Avatar", "AvatarImage", "AvatarFallback"],
  "@radix-ui/react-switch": ["Switch"],
  "@radix-ui/react-checkbox": ["Checkbox"],
  "@radix-ui/react-radio-group": ["RadioGroup", "RadioGroupItem"],
  "@radix-ui/react-slider": ["Slider"],
  "@radix-ui/react-toggle": ["Toggle"],
  "@radix-ui/react-toggle-group": ["ToggleGroup", "ToggleGroupItem"],
  "@radix-ui/react-collapsible": ["Collapsible", "CollapsibleTrigger", "CollapsibleContent"],
  "@radix-ui/react-scroll-area": ["ScrollArea", "ScrollBar"],
  "@radix-ui/react-tooltip": ["TooltipProvider", "Tooltip", "TooltipTrigger", "TooltipContent"],
  "@radix-ui/react-hover-card": ["HoverCard", "HoverCardTrigger", "HoverCardContent"],
  "@radix-ui/react-alert-dialog": [
    "AlertDialog",
    "AlertDialogTrigger",
    "AlertDialogPortal",
    "AlertDialogOverlay",
    "AlertDialogContent",
    "AlertDialogHeader",
    "AlertDialogFooter",
    "AlertDialogTitle",
    "AlertDialogDescription",
    "AlertDialogAction",
    "AlertDialogCancel",
  ],
  "@radix-ui/react-dropdown-menu": [
    "DropdownMenu",
    "DropdownMenuPortal",
    "DropdownMenuTrigger",
    "DropdownMenuContent",
    "DropdownMenuGroup",
    "DropdownMenuLabel",
    "DropdownMenuItem",
    "DropdownMenuCheckboxItem",
    "DropdownMenuRadioGroup",
    "DropdownMenuRadioItem",
    "DropdownMenuSeparator",
    "DropdownMenuShortcut",
    "DropdownMenuSub",
    "DropdownMenuSubTrigger",
    "DropdownMenuSubContent",
  ],
  "@radix-ui/react-context-menu": [
    "ContextMenu",
    "ContextMenuTrigger",
    "ContextMenuPortal",
    "ContextMenuContent",
    "ContextMenuItem",
    "ContextMenuCheckboxItem",
    "ContextMenuRadioGroup",
    "ContextMenuRadioItem",
    "ContextMenuLabel",
    "ContextMenuSeparator",
    "ContextMenuShortcut",
    "ContextMenuGroup",
    "ContextMenuSub",
    "ContextMenuSubTrigger",
    "ContextMenuSubContent",
  ],
  "@radix-ui/react-menubar": [
    "Menubar",
    "MenubarMenu",
    "MenubarTrigger",
    "MenubarContent",
    "MenubarItem",
    "MenubarSeparator",
    "MenubarShortcut",
    "MenubarCheckboxItem",
    "MenubarRadioGroup",
    "MenubarRadioItem",
    "MenubarPortal",
    "MenubarSub",
    "MenubarSubTrigger",
    "MenubarSubContent",
    "MenubarGroup",
    "MenubarLabel",
  ],
  "@radix-ui/react-navigation-menu": [
    "NavigationMenu",
    "NavigationMenuList",
    "NavigationMenuItem",
    "NavigationMenuTrigger",
    "NavigationMenuContent",
    "NavigationMenuLink",
    "NavigationMenuViewport",
    "NavigationMenuIndicator",
  ],
};

const LUCIDE_ICON_MAP: Readonly<Record<string, string>> = {
  X: "XIcon",
  XIcon: "XIcon",
  Check: "CheckIcon",
  CheckIcon: "CheckIcon",
  ChevronDown: "ChevronDownIcon",
  ChevronDownIcon: "ChevronDownIcon",
  ChevronUp: "ChevronUpIcon",
  ChevronUpIcon: "ChevronUpIcon",
  ChevronLeft: "ChevronLeftIcon",
  ChevronLeftIcon: "ChevronLeftIcon",
  ChevronRight: "ChevronRightIcon",
  ChevronRightIcon: "ChevronRightIcon",
  ChevronsUpDown: "ChevronsUpDownIcon",
  ChevronsUpDownIcon: "ChevronsUpDownIcon",
  Search: "SearchIcon",
  SearchIcon: "SearchIcon",
  Circle: "CircleIcon",
  CircleIcon: "CircleIcon",
  Minus: "MinusIcon",
  MinusIcon: "MinusIcon",
  Plus: "PlusIcon",
  PlusIcon: "PlusIcon",
  MoreHorizontal: "MoreHorizontalIcon",
  MoreHorizontalIcon: "MoreHorizontalIcon",
  MoreVertical: "MoreVerticalIcon",
  MoreVerticalIcon: "MoreVerticalIcon",
  PanelLeft: "PanelLeftIcon",
  PanelLeftIcon: "PanelLeftIcon",
  Loader2: "Loader2Icon",
  Loader2Icon: "Loader2Icon",
  AlertCircle: "AlertCircleIcon",
  AlertCircleIcon: "AlertCircleIcon",
  Info: "InfoIcon",
  InfoIcon: "InfoIcon",
  ArrowLeft: "ArrowLeftIcon",
  ArrowLeftIcon: "ArrowLeftIcon",
  ArrowRight: "ArrowRightIcon",
  ArrowRightIcon: "ArrowRightIcon",
  Copy: "CopyIcon",
  CopyIcon: "CopyIcon",
  GripVertical: "GripVerticalIcon",
  GripVerticalIcon: "GripVerticalIcon",
  Calendar: "CalendarIcon",
  CalendarIcon: "CalendarIcon",
  Sun: "SunIcon",
  SunIcon: "SunIcon",
  Moon: "MoonIcon",
  MoonIcon: "MoonIcon",
  Eye: "EyeIcon",
  EyeIcon: "EyeIcon",
  EyeOff: "EyeOffIcon",
  EyeOffIcon: "EyeOffIcon",
  Trash: "TrashIcon",
  TrashIcon: "TrashIcon",
};

/**
 * Resolves a `<Namespace>.<Prop>` Radix UI member expression (such as `DialogPrimitive.Content`
 * or `SwitchPrimitive.Root`) to its `@vela/shadcn-runtime` component name or intrinsic fallback tag.
 */
export function resolveRadixMemberName(
  specifier: string,
  prop: string,
): { symbol: string; isIntrinsic: boolean } {
  const prefix = RADIX_PREFIX_MAP[specifier];
  const allowed = RADIX_SPECIFIER_MAP[specifier] ?? [];
  if (prop === "Root" && prefix) {
    return { symbol: prefix, isIntrinsic: false };
  }
  if (prop === "Provider" && prefix === "Tooltip") {
    return { symbol: "TooltipProvider", isIntrinsic: false };
  }
  if (prefix) {
    const prefixed = `${prefix}${prop}`;
    if (allowed.includes(prefixed)) {
      return { symbol: prefixed, isIntrinsic: false };
    }
  }
  if (allowed.includes(prop)) {
    return { symbol: prop, isIntrinsic: false };
  }
  // Decorative Radix sub-elements (e.g. SwitchPrimitive.Thumb, CheckboxPrimitive.Indicator)
  if (prop === "Indicator" || prop === "Thumb" || prop === "Track" || prop === "Range") {
    return { symbol: "span", isIntrinsic: true };
  }
  return { symbol: "div", isIntrinsic: true };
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
      else if (name === "ReactNode") {
        plan.velaTypeImports.add("Child");
      } else if (name === "ComponentProps" || name === "ComponentPropsWithoutRef") {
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
      if (name === "Root" && prefix) {
        plan.runtimeImports.add(prefix);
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

  plan.passthroughImports.push(specifier);
  return false;
}
