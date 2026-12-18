export { SHADCN_ADAPTER_SCHEMA } from "./presets/shadcn.ts";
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
