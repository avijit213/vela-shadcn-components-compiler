import { transform } from "@vela/compiler";
import {
  HEADLESSUI_ADAPTER_SCHEMA,
  REACT_ARIA_ADAPTER_SCHEMA,
  SHADCN_ADAPTER_SCHEMA,
} from "@vela/shadcn-schema";
import { describe, expect, it } from "vitest";
import { compileShadcnComponent, velaShadcnPlugin } from "../src/index.ts";

function assertVelaValid(code: string, filename: string): void {
  transform(code, { target: "client", filename, dev: false });
  transform(code, { target: "server", filename, dev: false });
}

describe("Multi-library adapter conformance & Vite plugin", () => {
  it("compiles @headlessui/react Dialog & Tabs components into valid Vela TSX", () => {
    const src = `
      "use client";
      import { useState } from "react";
      import { Dialog, DialogPanel, DialogTitle, Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/react";

      export function HeadlessModal() {
        const [open, setOpen] = useState(false);
        return (
          <Dialog open={open} onClose={() => setOpen(false)}>
            <DialogPanel className="rounded-lg p-4">
              <DialogTitle>Settings</DialogTitle>
              <TabGroup itemIds={["a", "b"]}>
                <TabList>
                  <Tab value="a">A</Tab>
                  <Tab value="b">B</Tab>
                </TabList>
                <TabPanels>
                  <TabPanel value="a">Panel A</TabPanel>
                  <TabPanel value="b">Panel B</TabPanel>
                </TabPanels>
              </TabGroup>
            </DialogPanel>
          </Dialog>
        );
      }
    `;

    const result = compileShadcnComponent(src, {
      filename: "HeadlessModal.tsx",
      adapter: HEADLESSUI_ADAPTER_SCHEMA,
      validateWithVela: assertVelaValid,
    });

    expect(result.code).not.toContain("@headlessui/react");
    expect(result.code).not.toContain('"use client"');
    expect(result.code).toContain('from "@vela/shadcn-runtime"');
    expect(result.code).toContain("<DialogPanel class=");
    expect(result.code).toContain("const open = signal(false);");
  });

  it("compiles react-aria-components Button & Tabs (isDisabled -> disabled, onPress -> onClick)", () => {
    const src = `
      import { Button, Tab, TabList, TabPanel, Tabs } from "react-aria-components";

      export function AriaDemo({ disabled }: { disabled?: boolean }) {
        return (
          <div className="space-y-4">
            <Button isDisabled={disabled} onPress={() => console.log("pressed")}>
              Save
            </Button>
            <Tabs itemIds={["one"]}>
              <TabList>
                <Tab value="one">One</Tab>
              </TabList>
              <TabPanel value="one">Body</TabPanel>
            </Tabs>
          </div>
        );
      }
    `;

    const result = compileShadcnComponent(src, {
      filename: "AriaDemo.tsx",
      adapter: REACT_ARIA_ADAPTER_SCHEMA,
      validateWithVela: assertVelaValid,
    });

    expect(result.code).not.toContain("react-aria-components");
    expect(result.code).toContain("disabled={disabled}");
    expect(result.code).toContain("onClick={() =>");
    expect(result.code).toContain('from "@vela/shadcn-runtime"');
  });

  it("transforms React/shadcn files on import in velaShadcnPlugin", () => {
    const plugin = velaShadcnPlugin({ adapter: SHADCN_ADAPTER_SCHEMA });
    const raw = `import * as React from "react";\nexport function Chip({ className }: React.ComponentProps<"span">) { return <span className={className}>Hi</span>; }\n`;

    const skipped = plugin.transform(raw, "/app/src/routes/index.tsx");
    expect(skipped).toBeNull();

    const transformed = plugin.transform(raw, "/app/src/components/ui/Chip.tsx");
    expect(transformed).not.toBeNull();
    expect(transformed?.code).toContain('from "@vela/shadcn-runtime"');
    expect(transformed?.code).toContain("class={className}");
  });

  it("compiles sonner, cmdk, and vaul composite shadcn components into valid Vela TSX", () => {
    const src = `
      "use client";
      import { Command as CommandPrimitive } from "cmdk";
      import { Drawer as DrawerPrimitive } from "vaul";
      import { toast, Toaster } from "sonner";

      export function CompositeDemo() {
        return (
          <div>
            <DrawerPrimitive.Root>
              <DrawerPrimitive.Trigger>Open Drawer</DrawerPrimitive.Trigger>
              <DrawerPrimitive.Content className="p-4">
                <CommandPrimitive.Input placeholder="Search..." />
                <button type="button" onClick={() => toast.success("Done")}>Notify</button>
              </DrawerPrimitive.Content>
            </DrawerPrimitive.Root>
            <Toaster />
          </div>
        );
      }
    `;

    const result = compileShadcnComponent(src, {
      filename: "CompositeDemo.tsx",
      adapter: SHADCN_ADAPTER_SCHEMA,
      validateWithVela: assertVelaValid,
    });

    expect(result.code).not.toContain('"cmdk"');
    expect(result.code).not.toContain('"vaul"');
    expect(result.code).not.toContain('"sonner"');
    expect(result.code).toContain("<Drawer>");
    expect(result.code).toContain("<CommandInput");
    expect(result.code).toContain("<Toaster />");
  });
});
