import { mergeAdapters } from "../validate.ts";
import { SHADCN_ADAPTER_SCHEMA } from "./shadcn.ts";

/** Built-in open adapter preset for `react-aria-components` compiled onto `@vela/shadcn-runtime`. */
export const REACT_ARIA_ADAPTER_SCHEMA = mergeAdapters(SHADCN_ADAPTER_SCHEMA, {
  name: "@vela/adapter-react-aria",
  version: "1.0.0",
  runtimePackage: "@vela/shadcn-runtime",
  imports: {
    ...SHADCN_ADAPTER_SCHEMA.imports,
    namespacePrefixes: ["react-aria-components", ...SHADCN_ADAPTER_SCHEMA.imports.namespacePrefixes],
    namespacePackages: {
      "react-aria-components": {
        prefix: "Aria",
        exports: [
          "Button",
          "Checkbox",
          "Dialog",
          "DialogTrigger",
          "Heading",
          "Label",
          "ListBox",
          "ListBoxItem",
          "Modal",
          "Popover",
          "Radio",
          "RadioGroup",
          "Select",
          "SelectValue",
          "Switch",
          "Tab",
          "TabList",
          "TabPanel",
          "Tabs",
          "Tooltip",
          "TooltipTrigger",
        ],
      },
      ...SHADCN_ADAPTER_SCHEMA.imports.namespacePackages,
    },
  },
  jsx: {
    attributes: {
      ...SHADCN_ADAPTER_SCHEMA.jsx.attributes,
      isDisabled: "disabled",
      onPress: "onClick",
      isSelected: "checked",
      defaultSelectedKey: "defaultValue",
    },
    polymorphic: SHADCN_ADAPTER_SCHEMA.jsx.polymorphic,
  },
});
