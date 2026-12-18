export { BUILTIN_REGISTRY } from "./builtin.ts";
export {
  BuiltinRegistrySource,
  createRegistrySourceChain,
  LocalDirectoryRegistrySource,
  type RegistrySource,
  RemoteRegistrySource,
  resolveRegistryTree,
} from "./fetch.ts";
export {
  type BuildRegistryResult,
  buildStaticRegistry,
  type ScaffoldLibraryResult,
  scaffoldComponentLibrary,
} from "./library.ts";
export {
  type ComponentsConfig,
  parseRegistryItem,
  type RegistryFile,
  type RegistryItem,
} from "./schema.ts";
export {
  generateComponentsJson,
  generateShadcnThemeCss,
  THEME_PRESETS,
  type ThemePresetName,
} from "./theme.ts";
