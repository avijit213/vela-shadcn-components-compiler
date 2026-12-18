import { transform } from "@vela/compiler";
import { SHADCN_ADAPTER_SCHEMA } from "@vela/shadcn-schema";
import { describe, expect, it } from "vitest";
import { compileShadcnComponent } from "../src/compile.ts";
import { compileWithRustNative, compileWithRustWasm } from "../src/rust-bridge.ts";

const BUTTON_SOURCE = `
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={className} {...props} />;
  }
);

export { Button };
`;

const SHADOWED_AND_SHORTHAND_SOURCE = `
import { useState } from "react";

export function Pagination({ total }: { total: number }) {
  const [page, setPage] = useState(1);
  const around = (page: number, total: number) => page + total;
  const stateObj = { page };
  return (
    <div onClick={() => setPage(page + 1)}>
      {around(2, total)} {stateObj.page}
    </div>
  );
}
`;

describe("rust-bridge (N-API + WASM)", () => {
  it("compiles Button via native N-API addon and passes @vela/compiler validation", () => {
    const res = compileWithRustNative(
      BUTTON_SOURCE,
      "Button.tsx",
      SHADCN_ADAPTER_SCHEMA.runtimePackage,
      SHADCN_ADAPTER_SCHEMA,
    );
    expect(res).not.toBeNull();
    if (!res) return;
    expect(res.code).toContain("Slot");
    expect(res.code).toContain("Primitive.button");
    expect(res.code).not.toContain("forwardRef");
    expect(res.code).toContain("class={");

    const client = transform(res.code, { filename: "Button.tsx", target: "client", dev: false });
    expect(client.code.length).toBeGreaterThan(0);
    const server = transform(res.code, { filename: "Button.tsx", target: "server", dev: false });
    expect(server.code.length).toBeGreaterThan(0);
  });

  it("compiles Button via WASM fallback with identical output", () => {
    const nativeRes = compileWithRustNative(
      BUTTON_SOURCE,
      "Button.tsx",
      SHADCN_ADAPTER_SCHEMA.runtimePackage,
      SHADCN_ADAPTER_SCHEMA,
    );
    const wasmRes = compileWithRustWasm(
      BUTTON_SOURCE,
      "Button.tsx",
      SHADCN_ADAPTER_SCHEMA.runtimePackage,
      SHADCN_ADAPTER_SCHEMA,
    );
    expect(wasmRes).not.toBeNull();
    expect(wasmRes?.code).toBe(nativeRes?.code);
  });

  it("preserves shadowed parameters and expands shorthand properties in Rust", () => {
    const res = compileShadcnComponent(SHADOWED_AND_SHORTHAND_SOURCE, {
      filename: "Pagination.tsx",
    });
    expect(res.code).toContain("signal(1)");
    expect(res.code).toContain("page.set(page() + 1)");
    expect(res.code).toContain("page + total");
    expect(res.code).not.toContain("page() + total");
    expect(res.code).toContain("page: page()");
  });
});
