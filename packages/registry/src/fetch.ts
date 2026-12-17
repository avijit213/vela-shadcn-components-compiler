import { BUILTIN_REGISTRY } from "./builtin.ts";
import { parseRegistryItem, type RegistryItem } from "./schema.ts";

export const DEFAULT_SHADCN_REGISTRY_URL = "https://ui.shadcn.com/r/styles/new-york-v4";

/**
 * Resolves a shadcn/ui registry item by name (or JSON URL) from the built-in catalog or a remote
 * shadcn registry (defaulting to {@link DEFAULT_SHADCN_REGISTRY_URL}), recursively collecting
 * `registryDependencies` in topological order.
 */
export async function resolveRegistryTree(
  names: readonly string[],
  options?: { readonly registryUrl?: string | undefined; readonly fetchImpl?: typeof fetch | undefined },
): Promise<readonly RegistryItem[]> {
  const fetchFn = options?.fetchImpl ?? fetch;
  const baseUrl = (options?.registryUrl ?? DEFAULT_SHADCN_REGISTRY_URL).replace(/\/$/, "");
  const resolved = new Map<string, RegistryItem>();

  const loadOne = async (rawName: string): Promise<void> => {
    const name = rawName.replace(/^ui:/, "");
    if (resolved.has(name)) return;
    let item = BUILTIN_REGISTRY[name];
    if (!item) {
      const url =
        name.startsWith("http://") || name.startsWith("https://") ? name : `${baseUrl}/${name}.json`;
      const res = await fetchFn(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch registry item "${name}" from ${url} (${res.status}).`);
      }
      const json: unknown = await res.json();
      item = parseRegistryItem(json);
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
