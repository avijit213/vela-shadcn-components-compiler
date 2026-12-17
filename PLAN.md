# Vela shadcn/ui Components Compiler — End-to-End Plan (`PLAN.md`)

> A dedicated compiler, CLI, and compatibility runtime for compiling React/Radix/Base UI **shadcn/ui** components (and `ui.shadcn.com` registry items) into idiomatic, zero-VDOM, signal-driven **Vela TSX** components.

---

## 1. Goals & Non-Goals

### Goals
1. **100% Idiomatic Vela Output:** Compiled components use fine-grained signals (`signal`, `computed`, `effect`), `class` instead of `className`, `createContext`/`useContext`, `mergeProps`, `<Portal>`, and Vela's `vela/ui` accessible primitives — zero React runtime in production.
2. **Registry-Native (`components.json` + CLI):** Fetch or read standard shadcn/ui registry JSONs (`button`, `card`, `dialog`, `tabs`, `select`, `accordion`, `popover`, `combobox`, `toast`, `input`, `badge`, `table`, etc.) and compile them directly into a Vela app's `src/components/ui/`.
3. **Tailwind CSS v4 Ready:** Generate CSS variable theme tokens (`@theme inline` + `:root`/`.dark`), `cn()` (`clsx` + `tailwind-merge`), and `cva`-compatible variant helpers.
4. **End-to-End Verification:** Every compiled component is verified across TypeScript (`tsc --noEmit`), Vela JSX compilation (client + server targets via `@vela/compiler`), SSR rendering, DOM hydration/interactivity, WAI-ARIA keyboard navigation, and Playwright E2E + axe-core accessibility checks.

### Non-Goals
- Running a React compatibility shim (`react-compat`) at runtime.
- Supporting arbitrary third-party React-only libraries outside shadcn/Radix/Base UI/Lucide patterns without explicit adapter mappings.

---

## 2. Repository Architecture

```text
vela-shadcn-components-compiler/
├── PLAN.md                         # This end-to-end architecture & execution plan
├── README.md                       # Quick start & CLI usage
├── package.json                    # pnpm workspace root (strict TS, Biome, Vitest, Playwright)
├── packages/
│   ├── compiler/                   # Core TypeScript AST compiler (Babel / TS Compiler API)
│   │   ├── src/
│   │   │   ├── parser.ts           # Parse TSX + extract imports, forwardRef, props, hooks
│   │   │   ├── transforms/
│   │   │   │   ├── imports.ts      # Rewrite react, @radix-ui/*, @base-ui/*, lucide-react → Vela
│   │   │   │   ├── jsx-props.ts    # className→class, htmlFor→for, onChange→onInput, style, spread
│   │   │   │   ├── forward-ref.ts  # Unwrap React.forwardRef & React.ComponentProps<T>
│   │   │   │   ├── hooks.ts        # useState→signal, useMemo→computed, useEffect→effect/onMount
│   │   │   │   ├── as-child.ts     # Transform Radix <Slot> / asChild → Vela mergeProps/Slot
│   │   │   │   └── variants.ts     # Preserve/optimize cva() & cn() calls
│   │   │   ├── emitter.ts          # Emit formatted Vela TSX + diagnostics report
│   │   │   └── index.ts
│   │   └── test/
│   │       ├── fixtures/           # Real upstream shadcn/ui component inputs
│   │       └── compiler.test.ts    # Snapshot + Vela compiler round-trip tests
│   ├── runtime/                    # Compound Vela UI bridge (`@vela/shadcn-runtime`)
│   │   ├── src/
│   │   │   ├── cn.ts               # clsx + tailwind-merge helper
│   │   │   ├── slot.ts             # `asChild` / `Slot` wrapper using Vela `mergeProps`
│   │   │   ├── context-bridge.ts   # Compound <Root>/<Trigger>/<Content> wrappers over `vela/ui`
│   │   │   ├── dismissable.ts      # Click-outside + Escape stack + <Portal> overlay layer
│   │   │   ├── icons.ts            # Lightweight SVG icon shims for lucide-react imports
│   │   │   └── index.ts
│   │   └── test/
│   │       └── runtime.test.ts     # SSR + happy-dom interaction & WAI-ARIA tests
│   ├── registry/                   # Registry fetcher, `components.json` reader & cache
│   │   ├── src/
│   │   │   ├── schema.ts           # Standard Schema / Zod-free validation for registry items
│   │   │   ├── fetch.ts            # Resolve local or remote shadcn registry JSON + dependencies
│   │   │   └── theme.ts            # Generate Tailwind v4 `@theme inline` CSS tokens
│   │   └── test/
│   └── cli/                        # `vela-shadcn` CLI (`init`, `add`, `compile`, `verify`)
│       ├── bin/vela-shadcn.mjs
│       └── src/
├── e2e/                            # Full-stack Vela test app + Playwright + axe-core E2E
│   ├── app/                        # Minimal Vela + Tailwind v4 app rendering compiled components
│   └── specs/                      # Browser interaction, SSR hydration, focus-trap, a11y specs
└── docs/
    └── mapping-matrix.md           # Component-by-component compatibility status
```

---

## 3. Compiler Transformation Pipeline (End-to-End)

```mermaid
flowchart LR
  A["Upstream shadcn/ui TSX<br/>(React + Radix/Base UI)"] --> B["1. Import & Dependency<br/>Rewriter"]
  B --> C["2. React Hook &<br/>forwardRef Lowering"]
  C --> D["3. JSX Attribute &<br/>Event Normalization"]
  D --> E["4. asChild / Slot &<br/>data-state Injection"]
  E --> F["Vela TSX Output<br/>(Zero React)"]
  F --> G["5. Vela Compiler Check<br/>(client + server targets)"]
  G --> H["6. Vitest + Playwright<br/>E2E & Axe A11y"]
```

### Stage-by-Stage Rules

1. **Import & Dependency Rewriter (`imports.ts`)**
   - Strip `"use client"` directives (Vela infers islands automatically).
   - Map `react` imports (`React`, `forwardRef`, `ComponentProps`, `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useId`, `createContext`, `useContext`) → `vela` / `vela/ui` equivalents.
   - Map `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-select`, `@radix-ui/react-accordion`, `@radix-ui/react-popover`, `@radix-ui/react-slot`, `@base-ui/react/*` → `@vela/shadcn-runtime` compound primitives backed by `vela/ui`.
   - Map `@/lib/utils` (`cn`) and `lucide-react` icons → local alias or `@vela/shadcn-runtime` SVG icons.
   - Emit an explicit diagnostic error (`UnsupportedDependency`) for unmapped third-party React packages rather than silently emitting broken imports.

2. **Component Signature & Hook Lowering (`forward-ref.ts`, `hooks.ts`)**
   - Unwrap `React.forwardRef<El, Props>((props, ref) => ...)` into a plain Vela function component `export function Button(props: ButtonProps): Child`.
   - Rewrite `React.ComponentProps<"button">` / `React.ComponentPropsWithoutRef<typeof Primitive>` → Vela `JSX.IntrinsicElements["button"]` / typed props interfaces (using `omitProps` / `mergeProps` from `vela` so reactive getters stay intact).
   - Lower `const [open, setOpen] = useState(false)` → `const open = signal(false)` and rewrite reads `open` → `open()` and writes `setOpen(v)` → `open.set(v)`.
   - Lower `useMemo(() => expr, deps)` → `computed(() => expr)`.
   - Lower `useEffect(fn, [])` → `onMount(fn)` and reactive `useEffect(fn, [dep])` → `effect(fn)`.
   - Lower `useId()` → `useStableId()` from `vela/ui`.

3. **JSX Attribute & Event Normalization (`jsx-props.ts`)**
   - `className` → `class`
   - `htmlFor` → `for`
   - `tabIndex` → `tabindex` (or keep typed prop)
   - `readOnly` → `readonly`
   - `onChange` on `<input>`/`<textarea>`/`<select>` → `onInput` (or normalized change handler)
   - `children` destructuring: preserve `props.children` access (never destructure reactive props directly before Vela's compiler props transform).

4. **`asChild` / `Slot` & `data-state` (`as-child.ts`)**
   - Rewrite `<Slot {...props}>{children}</Slot>` and `asChild` triggers to `@vela/shadcn-runtime`'s `<Slot>` (built on Vela's `mergeProps`).
   - Ensure compound primitives emit `data-state="open" | "closed"` (or `"active" | "inactive"`) and `data-slot="<name>"` so Tailwind CSS v4 selectors (`data-[state=open]:animate-in`, `group-data-[...]:...`) match upstream shadcn/ui styling 1:1.

5. **Validation Gate (`emitter.ts`)**
   - Every emitted `.tsx` file is immediately compiled in-memory with Vela's `@vela/compiler` (`transform(code, { target: "client" })` and `transform(code, { target: "server" })`) and type-checked (`tsc --noEmit`) before writing to disk.

---

## 4. Phased Implementation Roadmap

### Phase 1 — Foundation & Compiler Core (Weeks 1–2)
- [ ] Set up pnpm workspace, strict TypeScript (`strict`, `noUncheckedIndexedAccess`, no `any`, no `as` casts), Biome linting, and Vitest.
- [ ] Build AST parser & import rewriter (`imports.ts`), `forwardRef` unwrapper (`forward-ref.ts`), and JSX prop normalizer (`jsx-props.ts`).
- [ ] Implement Tier-1 stateless shadcn components (`Button`, `Badge`, `Card`, `Input`, `Label`, `Textarea`, `Separator`, `Skeleton`, `Alert`, `Table`).
- **Exit Gate:** All Tier-1 compiled components pass `tsc --noEmit`, `@vela/compiler` (client + server), and SSR `renderToString` snapshot tests.

### Phase 2 — Compound Headless Runtime & Overlays (Weeks 3–4)
- [ ] Build `@vela/shadcn-runtime` compound wrappers over `vela/ui` (`createDialog`, `createTabs`, `createSelect`, `createAccordion`, `createPopover`, `createCombobox`, `createToaster`, `createFocusTrap`).
- [ ] Implement `Slot` (`asChild` via `mergeProps`), `DismissableLayer` (click-outside + Escape stack + `<Portal>`), and `data-state` / `data-slot` attributes.
- [ ] Lower React hooks (`useState` → `signal`, `useMemo` → `computed`, `useEffect` → `onMount`/`effect`, `useId` → `useStableId`).
- [ ] Compile Tier-2 interactive shadcn components (`Dialog`, `Sheet`, `Tabs`, `Select`, `Accordion`, `Popover`, `Combobox`, `Toast`, `Switch`, `Checkbox`).
- **Exit Gate:** Differential tests verify SSR HTML + client hydration + keyboard navigation (`ArrowUp`/`ArrowDown`/`Tab`/`Escape`) in `happy-dom`.

### Phase 3 — Registry Fetcher, Tailwind v4 Theme & CLI (Week 5)
- [ ] Implement `vela-shadcn init` (generates `components.json`, `src/lib/utils.ts` with `cn()`, and Tailwind v4 `@theme inline` tokens in `src/styles/app.css`).
- [ ] Implement `vela-shadcn add <component...>` fetching from upstream shadcn registry JSON (or local fixture cache), resolving recursive `registryDependencies`, compiling to Vela TSX, and writing to `src/components/ui/`.
- [ ] Implement `vela-shadcn compile <file|dir>` for converting custom local React shadcn components.
- **Exit Gate:** `vela-shadcn init && vela-shadcn add button card dialog tabs select` produces a zero-error, buildable Vela + Tailwind v4 app.

### Phase 4 — End-to-End Test App, Playwright & A11y (Week 6)
- [ ] Build `e2e/app` (Vela + `@tailwindcss/vite` v4) showcasing all compiled Tier-1 and Tier-2 components.
- [ ] Add Playwright E2E suite testing:
  - SSR HTML delivery with zero hydration mismatches
  - Island activation & interactive state transitions (`Dialog` open/close, `Tabs` arrow-key switching, `Select` option picking, `Accordion` toggling, `Toast` dismissal)
  - Focus trap containment & focus restoration on `Dialog` close
  - `@axe-core/playwright` WCAG 2.1 AA audit across every component state
- **Exit Gate:** Full CI (`lint`, `typecheck`, `vitest`, `vite build`, `playwright test` + `axe`) green across Chromium, Firefox, and WebKit.

---

## 5. E2E Test Matrix

| Component | Tier | `vela/ui` Backing | SSR + Hydrate | Keyboard / Focus | Axe A11y |
|---|---|---|---|---|---|
| `Button`, `Badge`, `Card`, `Input`, `Label`, `Alert`, `Table` | T1 (Stateless) | — | ✅ | Native focus | ✅ |
| `Dialog` / `Sheet` | T2 (Overlay) | `createDialog` + `createFocusTrap` | ✅ | `Escape`, `Tab` trap, focus restore | ✅ |
| `Tabs` | T2 (Composite) | `createTabs` | ✅ | `ArrowLeft`/`Right`, `Home`/`End` | ✅ |
| `Select` | T2 (Listbox) | `createSelect` | ✅ | `ArrowUp`/`Down`, `Enter`, disabled skip | ✅ |
| `Combobox` | T2 (Autocomplete) | `createCombobox` | ✅ | Filter + option selection | ✅ |
| `Accordion` | T2 (Disclosure) | `createAccordion` | ✅ | `aria-expanded` / `role="region"` | ✅ |
| `Popover` | T2 (Overlay) | `createPopover` | ✅ | `Escape`, click-outside | ✅ |
| `Toast` | T2 (Live Region) | `createToaster` + `ToastRegion` | ✅ | `aria-live="polite"`, auto-dismiss | ✅ |

---

## 6. Success Criteria
1. **Zero React in Output:** Compiled `dist/` and `.vela/output/` contain 0 bytes of `react` or `react-dom`.
2. **Drop-in Registry UX:** Running `vela-shadcn add dialog tabs select` in any Vela app produces working, styled Tailwind v4 components with no manual edits.
3. **100% Verification:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm test:e2e` pass on every Tier-1 and Tier-2 component.
