import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { mergeAdapters, SHADCN_ADAPTER_SCHEMA } from "@vela/shadcn-schema";
import { parseRegistryItem, type RegistryItem } from "./schema.ts";
import { generateShadcnThemeCss } from "./theme.ts";

export interface ScaffoldLibraryResult {
  readonly rootDir: string;
  readonly packageName: string;
  readonly createdFiles: readonly string[];
}

export interface BuildRegistryResult {
  readonly outDir: string;
  readonly items: readonly RegistryItem[];
  readonly writtenFiles: readonly string[];
}

/**
 * Scaffolds a standalone Vela UI component library package with:
 * - `package.json`, `tsconfig.json`, and `src/index.ts`
 * - `src/components/button.tsx` starter component
 * - `src/styles/tokens.css` Tailwind v4 `@theme inline` tokens
 * - `adapter.schema.json` open adapter manifest
 */
export function scaffoldComponentLibrary(
  targetDir: string,
  options?: {
    readonly name?: string | undefined;
    readonly registryUrl?: string | undefined;
    readonly force?: boolean | undefined;
  },
): ScaffoldLibraryResult {
  const root = resolve(targetDir);
  const pkgName = options?.name ?? basename(root);
  const registryUrl = options?.registryUrl ?? `https://example.com/${pkgName}/r`;

  const adapter = mergeAdapters(SHADCN_ADAPTER_SCHEMA, {
    name: `${pkgName}-adapter`,
    runtimePackage: pkgName,
    registry: { defaultUrl: registryUrl, stripPathPrefix: "^registry/[^/]+/" },
  });

  const pkgJson = {
    name: pkgName,
    version: "0.1.0",
    type: "module",
    exports: {
      ".": "./src/index.ts",
      "./styles.css": "./src/styles/tokens.css",
    },
    scripts: {
      typecheck: "tsc --noEmit",
      "registry:build": "vela-shadcn lib build-registry .",
    },
    peerDependencies: {
      vela: "^2.0.0",
    },
    dependencies: {
      "@vela/shadcn-runtime": "^0.1.0",
      "class-variance-authority": "^0.7.1",
    },
  };

  const tsConfig = {
    compilerOptions: {
      target: "ES2023",
      module: "NodeNext",
      moduleResolution: "NodeNext",
      strict: true,
      noEmit: true,
      jsx: "preserve",
      jsxImportSource: "vela",
      allowImportingTsExtensions: true,
    },
    include: ["src/**/*.ts", "src/**/*.tsx"],
  };

  const starterButton = `import { type ComponentProps, cn } from "@vela/shadcn-runtime";
import { cva, type VariantProps } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border border-input bg-background hover:bg-accent",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3 text-xs",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button type="button" data-slot="button" class={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
`;

  const indexTs = `export { cn } from "@vela/shadcn-runtime";
export { Button, type ButtonProps, buttonVariants } from "./components/button.tsx";
`;

  const files: ReadonlyArray<readonly [string, string]> = [
    ["package.json", `${JSON.stringify(pkgJson, null, 2)}\n`],
    ["tsconfig.json", `${JSON.stringify(tsConfig, null, 2)}\n`],
    ["adapter.schema.json", `${JSON.stringify(adapter, null, 2)}\n`],
    ["src/styles/tokens.css", generateShadcnThemeCss()],
    ["src/components/button.tsx", starterButton],
    ["src/index.ts", indexTs],
  ];

  const createdFiles: string[] = [];
  for (const [rel, content] of files) {
    const abs = join(root, rel);
    if (existsSync(abs) && !options?.force) continue;
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content, "utf8");
    createdFiles.push(abs);
  }

  return { rootDir: root, packageName: pkgName, createdFiles };
}

/**
 * Scans `src/components/*.tsx` in a Vela UI library and emits static shadcn-compatible
 * `<name>.json` registry items + `index.json` into `dist/registry/`.
 */
export function buildStaticRegistry(
  rootDir: string,
  options?: { readonly componentsDir?: string | undefined; readonly outDir?: string | undefined },
): BuildRegistryResult {
  const root = resolve(rootDir);
  const compDir = resolve(root, options?.componentsDir ?? "src/components");
  const outDir = resolve(root, options?.outDir ?? "dist/registry");
  mkdirSync(outDir, { recursive: true });

  const entries = existsSync(compDir)
    ? readdirSync(compDir).filter((f) => f.endsWith(".tsx") || f.endsWith(".ts"))
    : [];

  const items: RegistryItem[] = [];
  const writtenFiles: string[] = [];

  for (const file of entries.sort()) {
    const name = file.replace(/\.[jt]sx?$/, "");
    const content = readFileSync(join(compDir, file), "utf8");
    const item = parseRegistryItem({
      name,
      type: "registry:ui",
      files: [{ path: `ui/${file}`, content }],
    });
    items.push(item);

    const dest = join(outDir, `${name}.json`);
    writeFileSync(dest, `${JSON.stringify(item, null, 2)}\n`, "utf8");
    writtenFiles.push(dest);
  }

  const indexPath = join(outDir, "index.json");
  writeFileSync(
    indexPath,
    `${JSON.stringify(
      items.map((i) => ({ name: i.name, type: i.type })),
      null,
      2,
    )}\n`,
    "utf8",
  );
  writtenFiles.push(indexPath);

  return { outDir, items, writtenFiles };
}
