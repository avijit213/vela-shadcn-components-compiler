import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { BUILTIN_REGISTRY } from "./builtin.ts";
import { parseRegistryItem, type RegistryItem } from "./schema.ts";

export const DEFAULT_SHADCN_REGISTRY_URL = "https://ui.shadcn.com/r/styles/new-york-v4";

/** Pluggable strategy for resolving a single shadcn/ui registry item by name or URL. */
export interface RegistrySource {
  resolve(name: string): Promise<RegistryItem | null>;
}

/** Resolves offline built-in shadcn/ui registry fixtures. */
export class BuiltinRegistrySource implements RegistrySource {
  async resolve(name: string): Promise<RegistryItem | null> {
    return BUILTIN_REGISTRY[name] ?? null;
  }
}

/** Resolves registry items from a local directory containing `<name>.json` files. */
export class LocalDirectoryRegistrySource implements RegistrySource {
  private readonly dir: string;

  constructor(dir: string) {
    this.dir = resolve(dir);
  }

  async resolve(name: string): Promise<RegistryItem | null> {
    const filePath = join(this.dir, `${name}.json`);
    if (!existsSync(filePath)) return null;
    const raw: unknown = JSON.parse(readFileSync(filePath, "utf8"));
    return parseRegistryItem(raw);
  }
}

/** Resolves registry items over HTTP from a shadcn-compatible registry URL. */
export class RemoteRegistrySource implements RegistrySource {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(baseUrl: string = DEFAULT_SHADCN_REGISTRY_URL, fetchImpl: typeof fetch = fetch) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.fetchImpl = fetchImpl;
  }

  async resolve(name: string): Promise<RegistryItem | null> {
    const url =
      name.startsWith("http://") || name.startsWith("https://") ? name : `${this.baseUrl}/${name}.json`;
    const res = await this.fetchImpl(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch registry item "${name}" from ${url} (${res.status}).`);
    }
    const json: unknown = await res.json();
    return parseRegistryItem(json);
  }
}

/** Factory assembling a prioritized {@link RegistrySource} chain. */
export function createRegistrySourceChain(options?: {
  readonly registryUrl?: string | undefined;
  readonly localDir?: string | undefined;
  readonly fetchImpl?: typeof fetch | undefined;
}): readonly RegistrySource[] {
  const sources: RegistrySource[] = [new BuiltinRegistrySource()];
  if (options?.localDir) {
    sources.push(new LocalDirectoryRegistrySource(options.localDir));
  }
  sources.push(
    new RemoteRegistrySource(
      options?.registryUrl ?? DEFAULT_SHADCN_REGISTRY_URL,
      options?.fetchImpl ?? fetch,
    ),
  );
  return sources;
}

/**
 * Resolves shadcn/ui registry items through a source chain, recursively collecting
 * `registryDependencies` in topological order.
 */
export async function resolveRegistryTree(
  names: readonly string[],
  options?: {
    readonly registryUrl?: string | undefined;
    readonly localDir?: string | undefined;
    readonly fetchImpl?: typeof fetch | undefined;
    readonly sources?: readonly RegistrySource[] | undefined;
  },
): Promise<readonly RegistryItem[]> {
  const sources = options?.sources ?? createRegistrySourceChain(options);
  const resolved = new Map<string, RegistryItem>();

  const loadOne = async (rawName: string): Promise<void> => {
    const name = rawName.replace(/^ui:/, "");
    if (resolved.has(name)) return;

    let item: RegistryItem | null = null;
    for (const source of sources) {
      item = await source.resolve(name);
      if (item !== null) break;
    }
    if (!item) {
      throw new Error(`Unknown shadcn component "${name}".`);
    }

    for (const dep of item.registryDependencies) {
      await loadOne(dep);
    }
    resolved.set(name, item);
  };

  for (const name of names) {
    await loadOne(name);
  }
  return [...resolved.values()];
}
