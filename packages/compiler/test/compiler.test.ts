import { transform } from "@vela/compiler";
import { mergeAdapters, SHADCN_ADAPTER_SCHEMA } from "@vela/shadcn-schema";
import { describe, expect, it } from "vitest";
import { compileShadcnComponent } from "../src/index.ts";

const SHADCN_BUTTON_FIXTURE = `"use client";
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva("inline-flex items-center justify-center rounded-md text-sm font-medium", {
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground",
      outline: "border border-input bg-background",
    },
  },
  defaultVariants: { variant: "default" },
});

export interface ButtonProps extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, asChild = false, ...props }, _ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant }), className)} {...props} />;
  },
);
`;

const SHADCN_COUNTER_DIALOG_FIXTURE = `"use client";
import { useState, useMemo, useEffect, useId } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function CounterDialog() {
  const [count, setCount] = useState(0);
  const doubled = useMemo(() => count * 2, [count]);
  const titleId = useId();
  useEffect(() => {
    document.title = String(count);
  }, [count]);

  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger className="px-4 py-2">Open</DialogPrimitive.Trigger>
      <DialogPrimitive.Content className={cn("p-6")}>
        <h2 id={titleId}>Count: {count} / {doubled}</h2>
        <button type="button" onClick={() => setCount(count + 1)}>Increment</button>
        <DialogPrimitive.Close><X /></DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Root>
  );
}
`;

describe("@vela/shadcn-compiler", () => {
  it("compiles shadcn Button (forwardRef, Slot, className, ComponentProps) and passes Vela client+server compiler", () => {
    const compiled = compileShadcnComponent(SHADCN_BUTTON_FIXTURE, {
      filename: "button.tsx",
      validateWithVela(code, filename) {
        transform(code, { target: "client", filename, dev: false });
        transform(code, { target: "server", filename, dev: false });
      },
    });

    expect(compiled.code).not.toContain('"use client"');
    expect(compiled.code).not.toContain("React.forwardRef");
    expect(compiled.code).not.toContain("className=");
    expect(compiled.code).toContain('from "@vela/shadcn-runtime"');
    expect(compiled.code).toContain("class={cn(");
    expect(compiled.rewrittenImports).toContain("@radix-ui/react-slot");
    expect(compiled.rewrittenImports).toContain("@/lib/utils");
  });

  it("lowers useState/useMemo/useEffect/useId, Radix Dialog namespace, and lucide-react icons", () => {
    const compiled = compileShadcnComponent(SHADCN_COUNTER_DIALOG_FIXTURE, {
      filename: "counter-dialog.tsx",
    });

    expect(compiled.code).toContain("const count = signal(0);");
    expect(compiled.code).toContain("const doubled = computed(() => count() * 2);");
    expect(compiled.code).toContain("count.set(count() + 1)");
    expect(compiled.code).toContain("useStableId()");
    expect(compiled.code).toContain("<Dialog>");
    expect(compiled.code).toContain("<XIcon />");
    expect(compiled.convertedHooks).toContain("useState->signal");
    expect(compiled.convertedHooks).toContain("useMemo->computed");
    expect(compiled.convertedHooks).toContain("useEffect->effect");
    expect(compiled.convertedHooks).toContain("useId->useStableId");
  });

  it("lowers SwitchPrimitive, useCallback, useRef, and React.HTMLAttributes into Vela TSX", () => {
    const src = `
      import * as React from "react";
      import * as SwitchPrimitive from "@radix-ui/react-switch";
      export interface SwitchBoxProps extends React.HTMLAttributes<HTMLDivElement> {
        checked?: boolean;
      }
      export function SwitchBox({ className, checked }: SwitchBoxProps) {
        const ref = React.useRef<HTMLDivElement | null>(null);
        const onToggle = React.useCallback(() => Boolean(ref.current), []);
        return (
          <div ref={ref} className={className} onClick={onToggle}>
            <SwitchPrimitive.Root checked={checked}>
              <SwitchPrimitive.Thumb />
            </SwitchPrimitive.Root>
          </div>
        );
      }
    `;
    const compiled = compileShadcnComponent(src, {
      filename: "switch-box.tsx",
      validateWithVela(code, filename) {
        transform(code, { target: "client", filename, dev: false });
        transform(code, { target: "server", filename, dev: false });
      },
    });
    expect(compiled.code).toContain("<Switch");
    expect(compiled.code).toContain("<span");
    expect(compiled.code).toContain('ComponentProps<"div">');
    expect(compiled.code).toContain("{ current: null }");
    expect(compiled.convertedHooks).toContain("useCallback->identity");
    expect(compiled.convertedHooks).toContain("useRef->refObject");
  });

  it("compiles a custom third-party React UI library using a custom AdapterSchema", () => {
    const customAdapter = mergeAdapters(SHADCN_ADAPTER_SCHEMA, {
      name: "@acme/adapter-ui",
      runtimePackage: "@acme/vela-runtime",
      imports: {
        namespacePackages: {
          "@acme/react-modal": {
            prefix: "AcmeModal",
            exports: ["AcmeModal", "AcmeModalBody"],
          },
        },
        namespacePrefixes: ["@acme/react-"],
      },
      jsx: {
        attributes: { ...SHADCN_ADAPTER_SCHEMA.jsx.attributes, isDisabled: "disabled" },
        polymorphic: SHADCN_ADAPTER_SCHEMA.jsx.polymorphic,
      },
    });

    const src = `
      import * as Modal from "@acme/react-modal";
      export function CustomModal({ isDisabled }: { isDisabled?: boolean }) {
        return (
          <Modal.Root>
            <Modal.Body className="p-4" isDisabled={isDisabled}>Hello</Modal.Body>
          </Modal.Root>
        );
      }
    `;
    const compiled = compileShadcnComponent(src, {
      filename: "custom-modal.tsx",
      adapter: customAdapter,
    });
    expect(compiled.code).toContain('from "@acme/vela-runtime"');
    expect(compiled.code).toContain("<AcmeModal>");
    expect(compiled.code).toContain('<AcmeModalBody class="p-4" disabled={isDisabled}>');
  });
});
