# shadcn/ui Compatibility Mapping Matrix

| Component | Upstream Source | Vela Target | Status |
|---|---|---|---|
| `Button` | `@radix-ui/react-slot` + `cva` | `@vela/shadcn-runtime` (`Slot`) + `cn()` | ✅ Compiled & Verified |
| `Badge` | `cva` + `React.ComponentProps<"span">` | `JSX.IntrinsicElements["span"]` + `cn()` | ✅ Compiled & Verified |
| `Card` | `React.ComponentProps<"div">` | Native Vela TSX + `cn()` | ✅ Compiled & Verified |
| `Input` | `React.forwardRef<HTMLInputElement>` | Plain Vela function component | ✅ Compiled & Verified |
| `Dialog` | `@radix-ui/react-dialog` | `vela/ui` (`createDialog` + `createFocusTrap`) | ✅ Compiled & Verified |
| `Tabs` | `@radix-ui/react-tabs` | `vela/ui` (`createTabs`) | ✅ Compiled & Verified |
| `Accordion` | `@radix-ui/react-accordion` | `vela/ui` (`createAccordion`) | ✅ Compiled & Verified |
| `Select` | `@radix-ui/react-select` | `vela/ui` (`createSelect`) | ✅ Compiled & Verified |
| `Popover` | `@radix-ui/react-popover` | `vela/ui` (`createPopover`) | ✅ Compiled & Verified |
