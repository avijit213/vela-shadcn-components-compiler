# Open Adapter Schema

`@vela/shadcn-schema` defines an open, versioned JSON Schema (`packages/schema/vela.adapter.schema.json`) so **any** React UI library can be compiled to Vela via declarative configuration.

## Built-in Adapter Presets

- `shadcn` — Radix UI, Base UI, Lucide, Sonner, `cmdk`, `vaul`, `react-hook-form`, `react-day-picker`, `@tanstack/react-table`, `embla-carousel-react`
- `headlessui` — `@headlessui/react` (`Dialog`, `DialogPanel`, `TabGroup`, `TabPanels`, `Disclosure`, `Listbox`, `Menu`, `Popover`, `Switch`)
- `react-aria` — `react-aria-components` (`Button`, `Dialog`, `Tabs`, `ListBox`, `Select`, `Switch`, `Checkbox`, `isDisabled` → `disabled`, `onPress` → `onClick`)

## CLI Usage

```bash
pnpm exec vela-shadcn compile ./Modal.tsx ./src/components/ui/Modal.tsx --adapter headlessui
pnpm exec vela-shadcn schema validate ./my-adapter.schema.json
pnpm exec vela-shadcn schema test ./my-adapter.schema.json
```

## Extending an Adapter

```ts
import { mergeAdapters, SHADCN_ADAPTER_SCHEMA } from "@vela/shadcn-schema";

export const acmeAdapter = mergeAdapters(SHADCN_ADAPTER_SCHEMA, {
  name: "@acme/adapter-ui",
  runtimePackage: "@acme/vela-runtime",
  jsx: {
    attributes: { ...SHADCN_ADAPTER_SCHEMA.jsx.attributes, isDisabled: "disabled" },
    polymorphic: SHADCN_ADAPTER_SCHEMA.jsx.polymorphic,
  },
});
```
