import { describe, expect, it } from "vitest";
import {
  mergeAdapters,
  resolveNamespaceMember,
  SHADCN_ADAPTER_SCHEMA,
  validateAdapterSchema,
} from "../src/index.ts";

describe("@vela/shadcn-schema", () => {
  it("validates the built-in shadcn adapter preset and resolves namespace members", () => {
    const validated = validateAdapterSchema(SHADCN_ADAPTER_SCHEMA);
    expect(validated.name).toBe("@vela/adapter-shadcn");
    expect(
      resolveNamespaceMember(validated.imports.namespacePackages["@radix-ui/react-dialog"], "Content"),
    ).toEqual({ symbol: "DialogContent", isIntrinsic: false });
    expect(
      resolveNamespaceMember(validated.imports.namespacePackages["@radix-ui/react-switch"], "Thumb"),
    ).toEqual({ symbol: "span", isIntrinsic: true });
  });

  it("supports extending/merging adapters and rejects malformed schemas", () => {
    const custom = mergeAdapters(SHADCN_ADAPTER_SCHEMA, {
      name: "@acme/adapter-ui",
      runtimePackage: "@acme/vela-ui",
      jsx: {
        attributes: { isDisabled: "disabled" },
        polymorphic: SHADCN_ADAPTER_SCHEMA.jsx.polymorphic,
      },
    });
    expect(custom.runtimePackage).toBe("@acme/vela-ui");
    expect(custom.jsx.attributes["isDisabled"]).toBe("disabled");
    expect(custom.jsx.attributes["className"]).toBe("class");
    expect(() => validateAdapterSchema({})).toThrow(/Invalid AdapterSchema/);
  });
});
