// @vitest-environment happy-dom
import { flush, render, signal } from "vela";
import { describe, expect, it } from "vitest";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Checkbox,
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  cn,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Toaster,
  toast,
} from "../src/index.ts";

describe("@vela/shadcn-runtime", () => {
  it("merges classes and resolves Tailwind utility conflicts via cn()", () => {
    expect(cn("px-4 py-2 bg-red-500", "px-6 bg-indigo-600")).toBe("py-2 px-6 bg-indigo-600");
    expect(cn("text-sm", false && "font-bold", ["rounded-md", "rounded-lg"])).toBe("text-sm rounded-lg");
  });

  it("drives compound Dialog open/close state and data-state attributes", async () => {
    const open = signal(false);
    const root = document.createElement("div");
    document.body.append(root);
    const dispose = render(
      () => (
        <Dialog open={open}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogTitle>Settings</DialogTitle>
            <DialogClose>Close</DialogClose>
          </DialogContent>
        </Dialog>
      ),
      root,
    );

    const trigger = root.querySelector('[data-slot="dialog-trigger"]');
    const content = root.querySelector('[data-slot="dialog-content"]');
    expect(trigger?.getAttribute("data-state")).toBe("closed");
    expect(content?.getAttribute("data-state")).toBe("closed");

    if (trigger instanceof HTMLButtonElement) trigger.click();
    await flush();
    expect(open()).toBe(true);
    expect(content?.getAttribute("data-state")).toBe("open");

    const closeBtn = root.querySelector('[data-slot="dialog-close"]');
    if (closeBtn instanceof HTMLButtonElement) closeBtn.click();
    await flush();
    expect(open()).toBe(false);
    dispose();
    root.remove();
  });

  it("supports Tabs keyboard navigation, Accordion disclosure, and Select choice", async () => {
    const root = document.createElement("div");
    document.body.append(root);
    const dispose = render(
      () => (
        <div>
          <Tabs itemIds={["one", "two"]} defaultValue="one">
            <TabsList>
              <TabsTrigger value="one">One</TabsTrigger>
              <TabsTrigger value="two">Two</TabsTrigger>
            </TabsList>
            <TabsContent value="one">Panel One</TabsContent>
            <TabsContent value="two">Panel Two</TabsContent>
          </Tabs>

          <Accordion defaultValue="a1">
            <AccordionItem value="a1">
              <AccordionTrigger>Q1</AccordionTrigger>
              <AccordionContent>A1</AccordionContent>
            </AccordionItem>
          </Accordion>

          <Select
            options={[
              { value: "usd", label: "USD" },
              { value: "eur", label: "EUR" },
            ]}
            defaultValue="usd"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="usd">USD</SelectItem>
              <SelectItem value="eur">EUR</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ),
      root,
    );

    const tabList = root.querySelector('[data-slot="tabs-list"]');
    tabList?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await flush();
    const twoTrigger = root.querySelectorAll('[data-slot="tabs-trigger"]')[1];
    expect(twoTrigger?.getAttribute("data-state")).toBe("active");

    const accTrigger = root.querySelector('[data-slot="accordion-trigger"]');
    expect(accTrigger?.getAttribute("aria-expanded")).toBe("true");
    if (accTrigger instanceof HTMLButtonElement) accTrigger.click();
    await flush();
    expect(accTrigger?.getAttribute("aria-expanded")).toBe("false");

    const selectItems = root.querySelectorAll('[data-slot="select-item"]');
    const eurItem = selectItems[1];
    if (eurItem instanceof HTMLElement) eurItem.click();
    await flush();
    expect(root.querySelector('[data-slot="select-value"]')?.textContent).toBe("EUR");

    dispose();
    root.remove();
  });

  it("renders Switch, Checkbox, Command filtering, and Toaster notifications", async () => {
    const root = document.createElement("div");
    document.body.appendChild(root);

    const dispose = render(
      () => (
        <div>
          <Switch aria-label="Dark mode" />
          <Checkbox aria-label="Accept terms" />
          <Command>
            <CommandInput placeholder="Filter..." />
            <CommandList>
              <CommandGroup heading="Actions">
                <CommandItem value="Billing">Billing</CommandItem>
                <CommandItem value="Profile">Profile</CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
          <Toaster />
        </div>
      ),
      root,
    );

    const sw = root.querySelector('[data-slot="switch"]');
    expect(sw?.getAttribute("aria-checked")).toBe("false");
    if (sw instanceof HTMLButtonElement) sw.click();
    await flush();
    expect(sw?.getAttribute("aria-checked")).toBe("true");

    const cb = root.querySelector('[data-slot="checkbox"]');
    if (cb instanceof HTMLButtonElement) cb.click();
    await flush();
    expect(cb?.getAttribute("aria-checked")).toBe("true");

    const cmdInput = root.querySelector('[data-slot="command-input"]');
    if (cmdInput instanceof HTMLInputElement) {
      cmdInput.value = "prof";
      cmdInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
    await flush();
    const items = root.querySelectorAll('[data-slot="command-item"]');
    expect(items[0]?.hasAttribute("hidden")).toBe(true);
    expect(items[1]?.hasAttribute("hidden")).toBe(false);

    toast.success("Saved settings");
    await flush();
    expect(root.querySelector('[data-slot="toast"]')?.textContent).toContain("Saved settings");

    dispose();
    root.remove();
  });
});
