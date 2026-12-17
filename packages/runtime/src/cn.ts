import { type ClassValue, clsx } from "clsx";

const CONFLICT_GROUPS: readonly (readonly [string, RegExp])[] = [
  ["p", /^-?p-\S+$/],
  ["px", /^-?px-\S+$/],
  ["py", /^-?py-\S+$/],
  ["pt", /^-?pt-\S+$/],
  ["pr", /^-?pr-\S+$/],
  ["pb", /^-?pb-\S+$/],
  ["pl", /^-?pl-\S+$/],
  ["m", /^-?m-\S+$/],
  ["mx", /^-?mx-\S+$/],
  ["my", /^-?my-\S+$/],
  ["mt", /^-?mt-\S+$/],
  ["mr", /^-?mr-\S+$/],
  ["mb", /^-?mb-\S+$/],
  ["ml", /^-?ml-\S+$/],
  ["w", /^w-\S+$/],
  ["h", /^h-\S+$/],
  ["min-w", /^min-w-\S+$/],
  ["max-w", /^max-w-\S+$/],
  ["display", /^(block|inline-block|inline|flex|inline-flex|grid|inline-grid|hidden)$/],
  ["rounded", /^rounded(?:-(?:none|sm|md|lg|xl|2xl|3xl|full))?$/],
  ["bg", /^bg-(?!gradient-|none|clip-|origin-|repeat|cover|contain|center|top|bottom|left|right)\S+$/],
  ["text-size", /^text-(?:xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl)$/],
  ["font-weight", /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/],
  ["justify", /^justify-(?:start|end|center|between|around|evenly)$/],
  ["items", /^items-(?:start|end|center|baseline|stretch)$/],
];

function conflictKey(token: string): string | null {
  const colonIdx = token.lastIndexOf(":");
  const variant = colonIdx === -1 ? "" : token.slice(0, colonIdx + 1);
  const base = colonIdx === -1 ? token : token.slice(colonIdx + 1);
  for (const [group, pattern] of CONFLICT_GROUPS) {
    if (pattern.test(base)) return `${variant}${group}`;
  }
  return null;
}

/**
 * Merges conditional class values with deterministic Tailwind CSS utility conflict resolution
 * (later classes override earlier conflicting utilities in the same variant scope).
 *
 * @param inputs - Class names, arrays, or conditional objects accepted by `clsx`.
 * @returns Deduplicated class string.
 */
export function cn(...inputs: readonly ClassValue[]): string {
  const raw = clsx(...inputs);
  if (!raw) return "";
  const tokens = raw.split(/\s+/).filter(Boolean);
  const seenGroups = new Set<string>();
  const kept: string[] = [];

  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const token = tokens[i];
    if (!token) continue;
    const key = conflictKey(token);
    if (key !== null) {
      if (seenGroups.has(key)) continue;
      seenGroups.add(key);
    }
    kept.push(token);
  }

  kept.reverse();
  return kept.join(" ");
}
