import { HEADLESSUI_ADAPTER_SCHEMA } from "./presets/headlessui.ts";
import { REACT_ARIA_ADAPTER_SCHEMA } from "./presets/react-aria.ts";
import { SHADCN_ADAPTER_SCHEMA } from "./presets/shadcn.ts";
import type { AdapterSchema } from "./types.ts";

export type {
  AdapterRegistryConfig,
  AdapterSchema,
  AdapterSchemaOverride,
  HookLoweringConfig,
  IconPackageMapping,
  JsxLoweringConfig,
  NamespacePackageMapping,
  TypeLoweringConfig,
} from "./types.ts";
export {
  defineAdapter,
  mergeAdapters,
  resolveNamespaceMember,
  validateAdapterSchema,
} from "./validate.ts";
export { HEADLESSUI_ADAPTER_SCHEMA, REACT_ARIA_ADAPTER_SCHEMA, SHADCN_ADAPTER_SCHEMA };

/** Built-in adapter presets keyed by short CLI name. */
export const BUILTIN_ADAPTERS: Readonly<Record<string, AdapterSchema>> = {
  shadcn: SHADCN_ADAPTER_SCHEMA,
  headlessui: HEADLESSUI_ADAPTER_SCHEMA,
  "react-aria": REACT_ARIA_ADAPTER_SCHEMA,
};

/** Resolves a built-in adapter preset by name (`shadcn`, `headlessui`, `react-aria`). */
export function getBuiltinAdapter(name: string): AdapterSchema | undefined {
  return BUILTIN_ADAPTERS[name];
}
