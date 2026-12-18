import { transform } from "@vela/compiler";
import { HEADLESSUI_ADAPTER_SCHEMA, REACT_ARIA_ADAPTER_SCHEMA } from "@vela/shadcn-schema";
import { describe, expect, it } from "vitest";
import { BUILTIN_REGISTRY } from "../../registry/src/index.ts";
import { compileShadcnComponent } from "../src/compile.ts";

const UNIVERSAL_REACT_FIXTURES: readonly { readonly name: string; readonly source: string }[] = [
  {
    name: "ReducerAndPortalModal.tsx",
    source: `
      import * as React from "react";
      import { createPortal } from "react-dom";
      import { useControllableState } from "@radix-ui/react-use-controllable-state";

      type Action = { type: "inc" } | { type: "reset" };
      function counterReducer(state: number, action: Action): number {
        return action.type === "inc" ? state + 1 : 0;
      }

      export function ReducerAndPortalModal({
        open,
        children,
      }: {
        open?: boolean;
        children: React.ReactNode;
      }) {
        const [count, dispatch] = React.useReducer(counterReducer, 0);
        const [isOpen, setIsOpen] = useControllableState({ prop: open, defaultProp: false });
        const [isPending, startTransition] = React.useTransition();
        const deferred = React.useDeferredValue(count);
        const childCount = React.Children.count(children);

        React.useLayoutEffect(() => {
          if (count > 10) setIsOpen(false);
        });

        return (
          <React.Fragment>
            <button
              type="button"
              onClick={() => startTransition(() => dispatch({ type: "inc" }))}
            >
              {deferred} / {childCount} / {String(isPending)} / {String(isOpen)}
            </button>
            {isOpen ? createPortal(<div>{children}</div>, document.body) : null}
          </React.Fragment>
        );
      }
    `,
  },
  {
    name: "CloneElementToolbar.tsx",
    source: `
      import * as React from "react";
      import { Sparkles, Check } from "lucide-react";

      export function CloneElementToolbar({ item }: { item: React.ReactNode }) {
        const [active, setActive] = React.useState(false);
        const payload = { active };
        return (
          <div className="flex items-center gap-2" data-active={payload.active}>
            <Sparkles className="size-4" />
            <Check className="size-4" />
            <button type="button" onClick={() => setActive(!active)}>
              Toggle
            </button>
            {React.cloneElement(item, { "data-selected": active })}
          </div>
        );
      }
    `,
  },
];

describe("World-Component E2E Stress Matrix", () => {
  it("compiles all built-in shadcn/ui registry components through Rust + @vela/compiler (client + server)", () => {
    const items = Object.values(BUILTIN_REGISTRY);
    expect(items.length).toBeGreaterThanOrEqual(9);
    for (const item of items) {
      for (const file of item.files) {
        if (!file.path.endsWith(".tsx")) continue;
        const compiled = compileShadcnComponent(file.content, { filename: file.path });
        expect(compiled.code).not.toContain('from "react"');
        const client = transform(compiled.code, { target: "client", filename: file.path, dev: false });
        const server = transform(compiled.code, { target: "server", filename: file.path, dev: false });
        expect(client.code.length).toBeGreaterThan(0);
        expect(server.code.length).toBeGreaterThan(0);
      }
    }
  });

  it("compiles universal React APIs (useReducer, useControllableState, createPortal, Children, cloneElement, Fragment)", () => {
    for (const fixture of UNIVERSAL_REACT_FIXTURES) {
      const compiled = compileShadcnComponent(fixture.source, { filename: fixture.name });
      expect(compiled.code).not.toContain('from "react"');
      expect(compiled.code).not.toContain('from "react-dom"');
      const client = transform(compiled.code, { target: "client", filename: fixture.name, dev: false });
      const server = transform(compiled.code, { target: "server", filename: fixture.name, dev: false });
      expect(client.code.length).toBeGreaterThan(0);
      expect(server.code.length).toBeGreaterThan(0);
    }
  });

  it("compiles @headlessui/react and react-aria-components fixtures through Rust + @vela/compiler", () => {
    const headlessSource = `
      import { Dialog, DialogPanel, Button } from "@headlessui/react";
      export function HeadlessModal({ open, onClose }: { open: boolean; onClose: () => void }) {
        return (
          <Dialog open={open} onClose={onClose}>
            <DialogPanel className="p-4">
              <Button onClick={onClose}>Close</Button>
            </DialogPanel>
          </Dialog>
        );
      }
    `;
    const ariaSource = `
      import { Button, Dialog, Heading, Modal } from "react-aria-components";
      export function AriaSheet() {
        return (
          <Modal>
            <Dialog>
              <Heading>Settings</Heading>
              <Button>Save</Button>
            </Dialog>
          </Modal>
        );
      }
    `;

    const hCompiled = compileShadcnComponent(headlessSource, {
      filename: "HeadlessModal.tsx",
      adapter: HEADLESSUI_ADAPTER_SCHEMA,
    });
    expect(
      transform(hCompiled.code, { target: "client", filename: "HeadlessModal.tsx", dev: false }).code
        .length,
    ).toBeGreaterThan(0);
    expect(
      transform(hCompiled.code, { target: "server", filename: "HeadlessModal.tsx", dev: false }).code
        .length,
    ).toBeGreaterThan(0);

    const aCompiled = compileShadcnComponent(ariaSource, {
      filename: "AriaSheet.tsx",
      adapter: REACT_ARIA_ADAPTER_SCHEMA,
    });
    expect(
      transform(aCompiled.code, { target: "client", filename: "AriaSheet.tsx", dev: false }).code.length,
    ).toBeGreaterThan(0);
    expect(
      transform(aCompiled.code, { target: "server", filename: "AriaSheet.tsx", dev: false }).code.length,
    ).toBeGreaterThan(0);
  });
});
