/** Mapping rules for a namespace-style component package (e.g. `@radix-ui/react-dialog`). */
export interface NamespacePackageMapping {
  readonly prefix: string;
  readonly exports: readonly string[];
  readonly intrinsicSubparts?: readonly string[] | undefined;
}

/** Mapping rules for an icon package (e.g. `lucide-react`). */
export interface IconPackageMapping {
  readonly map: Readonly<Record<string, string>>;
  readonly fallback: string;
}

/** Hook lowering targets for React hooks. */
export interface HookLoweringConfig {
  readonly state: string;
  readonly memo: string;
  readonly mount: string;
  readonly effect: string;
  readonly stableId: string;
  readonly contextCreate: string;
  readonly contextRead: string;
}

/** JSX attribute and polymorphic `asChild` lowering configuration. */
export interface JsxLoweringConfig {
  readonly attributes: Readonly<Record<string, string>>;
  readonly polymorphic: {
    readonly prop: string;
    readonly slot: string;
    readonly intrinsicWrapper: string;
  };
}

/** TypeScript type lowering configuration. */
export interface TypeLoweringConfig {
  readonly htmlAttributes: Readonly<Record<string, string>>;
  readonly componentPropsNames: readonly string[];
  readonly reactNodeTarget: string;
  readonly elementRefTarget: string;
}

/** Registry endpoint configuration for CLI installation. */
export interface AdapterRegistryConfig {
  readonly defaultUrl: string;
  readonly stripPathPrefix?: string | undefined;
}

/**
 * Open adapter schema describing how a React-based component library
 * compiles to native Vela components and runtime primitives.
 */
export interface AdapterSchema {
  readonly name: string;
  readonly version: string;
  readonly runtimePackage: string;
  readonly extends?: readonly string[] | undefined;
  readonly imports: {
    readonly reactPackage: string;
    readonly namespacePackages: Readonly<Record<string, NamespacePackageMapping>>;
    readonly namespacePrefixes: readonly string[];
    readonly iconPackages: Readonly<Record<string, IconPackageMapping>>;
    readonly utilsSpecifiers: readonly string[];
    readonly utilsSuffix: string;
    readonly unsupportedPackages: readonly string[];
  };
  readonly hooks: HookLoweringConfig;
  readonly jsx: JsxLoweringConfig;
  readonly types: TypeLoweringConfig;
  readonly registry: AdapterRegistryConfig;
}

/** Partial override accepted by {@link mergeAdapters}. */
export interface AdapterSchemaOverride {
  readonly name?: string | undefined;
  readonly version?: string | undefined;
  readonly runtimePackage?: string | undefined;
  readonly imports?: Partial<AdapterSchema["imports"]> | undefined;
  readonly hooks?: Partial<HookLoweringConfig> | undefined;
  readonly jsx?: Partial<JsxLoweringConfig> | undefined;
  readonly types?: Partial<TypeLoweringConfig> | undefined;
  readonly registry?: Partial<AdapterRegistryConfig> | undefined;
}
