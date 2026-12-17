import { describe, expect, it } from "vitest";
import {
  BUILTIN_REGISTRY,
  generateComponentsJson,
  generateShadcnThemeCss,
  parseRegistryItem,
  resolveRegistryTree,
} from "../src/index.ts";

describe("@vela/shadcn-registry", () => {
  it("resolves built-in registry items and generates Tailwind v4 theme + components.json", async () => {
    const items = await resolveRegistryTree(["button", "dialog", "tabs", "select"]);
    expect(items.map((i) => i.name)).toEqual(["button", "dialog", "tabs", "select"]);
    expect(Object.keys(BUILTIN_REGISTRY).length).toBeGreaterThanOrEqual(8);

    const css = generateShadcnThemeCss();
    expect(css).toContain('@import "tailwindcss";');
    expect(css).toContain("@theme inline");
    expect(css).toContain("--color-primary: var(--primary);");

    const cfg: unknown = JSON.parse(generateComponentsJson());
    expect(typeof cfg === "object" && cfg !== null && Reflect.get(cfg, "style")).toBe("new-york");
  });

  it("validates remote registry JSON items with parseRegistryItem", async () => {
    const items = await resolveRegistryTree(["custom-chip"], {
      registryUrl: "https://registry.example/r",
      fetchImpl: async () =>
        Response.json({
          name: "custom-chip",
          files: [{ path: "ui/custom-chip.tsx", content: "export function Chip() { return <span />; }" }],
        }),
    });
    expect(items[0]?.name).toBe("custom-chip");
    expect(() => parseRegistryItem({})).toThrow(/Invalid registry item/);
  });
});
