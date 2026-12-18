import { mergeAdapters } from "../validate.ts";
import { SHADCN_ADAPTER_SCHEMA } from "./shadcn.ts";

/** Built-in open adapter preset for `@headlessui/react` compiled onto `@vela/shadcn-runtime`. */
export const HEADLESSUI_ADAPTER_SCHEMA = mergeAdapters(SHADCN_ADAPTER_SCHEMA, {
  name: "@vela/adapter-headlessui",
  version: "1.0.0",
  runtimePackage: "@vela/shadcn-runtime",
  imports: {
    ...SHADCN_ADAPTER_SCHEMA.imports,
    namespacePrefixes: ["@headlessui/react", ...SHADCN_ADAPTER_SCHEMA.imports.namespacePrefixes],
    namespacePackages: {
      "@headlessui/react": {
        prefix: "Headless",
        exports: [
          "Button",
          "Checkbox",
          "Dialog",
          "DialogPanel",
          "DialogTitle",
          "Disclosure",
          "DisclosureButton",
          "DisclosurePanel",
          "Listbox",
          "ListboxButton",
          "ListboxOption",
          "ListboxOptions",
          "Menu",
          "MenuButton",
          "MenuItem",
          "MenuItems",
          "Popover",
          "PopoverButton",
          "PopoverPanel",
          "RadioGroup",
          "Switch",
          "Tab",
          "TabGroup",
          "TabList",
          "TabPanel",
          "TabPanels",
        ],
      },
      ...SHADCN_ADAPTER_SCHEMA.imports.namespacePackages,
    },
  },
});
