# Rust Core Compiler Plan (`vela-react-compiler`)

> **Goal:** Make `vela-shadcn` (and any React-to-Vela adapter) convert **virtually any React or shadcn/ui component in the world** into zero-VDOM, signal-driven **Vela TSX** at install time (`vela-shadcn add`) and build time (`vite` plugin) with sub-millisecond Rust speed and strict E2E validation.

---

## 1. Should the Core Compiler Be in Rust?

**Yes — with a clear separation of concerns:**

| Concern | Best Layer | Why |
|---|---|---|
| **Parsing, Scope Analysis, AST Rewriting, Codegen** | **Rust (`oxc_parser` + `oxc_semantic` + `oxc_codegen`)** | 20–50x faster than `ts.transform()`; matches Vela's own `oxc` stack; enables zero-lag Vite `transform` and batch CLI installs. |
| **Semantic Compatibility ("any component works")** | **Compiler Rules + `@vela/shadcn-runtime`** | Speed alone does not make arbitrary React work; we need semantic lowering for `useRef`, `useReducer`, `useCallback`, `createPortal`, `React.Children`, controlled/uncontrolled state, and fallback JSX primitives. |
| **Open Library Rules (`AdapterSchema`)** | **JSON Schema (`@vela/shadcn-schema`)** | Passed into Rust as serialized config so shadcn/ui, Radix, Base UI, Headless UI, React Aria, and custom design systems all share one Rust engine. |
| **Final Vela Verification** | **`@vela/compiler` + `tsc` + Playwright** | Guarantees every compiled output builds for both Vela SSR and client hydration and passes WCAG 2.1 AA. |

---

## 2. Target Workspace Architecture

```text
vela-shadcn-components-compiler/
├── Cargo.toml                         # Rust workspace
├── crates/
│   ├── vela-react-core/               # Pure Rust AST engine (oxc_parser, oxc_semantic, oxc_codegen)
│   │   ├── src/
│   │   │   ├── schema.rs              # Deserializes AdapterSchema JSON
│   │   │   ├── analyzer.rs            # Scope-aware scan: hooks, state bindings, refs, JSX usage
│   │   │   ├── rules/
│   │   │   │   ├── directives.rs      # Strip "use client" / "use server"
│   │   │   │   ├── imports.rs         # Rewrite react, @radix-ui/*, @headlessui/*, lucide-react, cn
│   │   │   │   ├── hooks.rs           # useState/useMemo/useEffect/useReducer/useRef/useCallback/useId
│   │   │   │   ├── components.rs      # forwardRef, memo, React.Children, createPortal -> <Portal>
│   │   │   │   ├── types.rs           # ComponentProps, HTMLAttributes, ReactNode, ElementRef
│   │   │   │   └── jsx.rs             # className->class, onChange->onInput, asChild/Slot, tags
│   │   │   └── lib.rs                 # compile(source, filename, adapter_json) -> CompileResult
│   │   └── tests/                     # Rust snapshot + fixture tests
│   ├── vela-react-napi/               # Native Node.js addon via napi-rs (darwin-arm64, linux-x64, win32)
│   └── vela-react-wasm/               # wasm32-unknown-unknown fallback for browser / unsupported hosts
├── packages/
│   ├── compiler/                      # Loads native napi addon -> falls back to WASM -> TS fallback
│   ├── runtime/                       # Zero-React Vela runtime primitives & hooks shims
│   ├── schema/                        # Open AdapterSchema spec + presets
│   ├── registry/                      # Built-in + HTTP + local registry source chain
│   └── cli/                           # `vela-shadcn init|add|compile|diff|update|theme|schema|lib`
└── e2e/                               # Vela + Tailwind v4 app + Playwright + axe-core suite
```

---

## 3. Making "Any Component from the World" Work

To handle arbitrary third-party React components cleanly (not just simple Tailwind cards), the Rust core + runtime must close **5 universal React gaps**:

1. **Scope-Accurate Hook & Closure Lowering (`oxc_semantic`)**
   - Use `oxc_semantic` symbol tables (not naive identifier matching) so shadowed variables/parameters never collide (`function around(page, total)` stays `page`, outer signal reads become `page()`).
   - Expand `{ model, research }` shorthand objects to `{ model: model(), research: research() }`.
   - Support `useReducer(reducer, init)` → signal-backed `[state, dispatch]`, `useImperativeHandle` → ref callback, `useLayoutEffect` → `onMount`/`effect`, `useTransition`/`useDeferredValue` → passthrough shims.
2. **React Runtime APIs (`@vela/shadcn-runtime`)**
   - `createPortal(node, target)` → `<Portal mount={target}>{node}</Portal>`
   - `React.Children` (`map`, `count`, `only`, `toArray`) and `cloneElement` lightweight Vela compatibility helpers
   - `useControllableState({ prop, defaultProp, onChange })` (used heavily across Radix/shadcn components)
3. **Graceful Unknown-Package & Unknown-Icon Fallback**
   - Any unmapped `lucide-react` icon compiles to `<GenericIcon />` (or dynamic SVG registry) with a `SHADCN_W001` warning rather than failing at runtime.
   - Any unmapped `@radix-ui/react-*` / `@base-ui/*` primitive sub-element (`*.Root`, `*.Trigger`, `*.Content`, `*.Item`) lowers to an accessible `Primitive` or diagnostic-annotated shim.
4. **Auto-Typing & Strict TypeScript Output**
   - Preserve generic type arguments (`forwardRef<HTMLButtonElement, ButtonProps>` → `(props: ButtonProps)`).
   - Lower `ComponentProps<typeof Primitive>`, `HTMLAttributes<T>`, `ReactNode`, `CSSProperties`, and event handler types (`React.MouseEvent` → `MouseEvent`).
5. **Compile-Time Validation Gate**
   - Every compiled component runs through `@vela/compiler` `transform(..., { target: "client" })` and `transform(..., { target: "server" })` before being written or served.

---

## 4. End-to-End Implementation Phases

### Phase 1 — Rust Workspace & `oxc` Core (`crates/vela-react-core`)
- Initialize Cargo workspace (`oxc_parser`, `oxc_ast`, `oxc_semantic`, `oxc_codegen`, `serde`, `serde_json`).
- Implement `AdapterSchema` deserialization matching `packages/schema/vela.adapter.schema.json`.
- Build scope-aware `analyzer.rs` using `oxc_semantic` to map `useState` / `useReducer` symbols and JSX references.
- **Exit Gate:** `cargo test` passes unit & snapshot tests on `Button`, `CounterDialog`, `SwitchBox`, `Pagination`, and `PromptBox` fixtures.

### Phase 2 — Full Semantic AST Lowering (`rules/*`)
- Port and extend all compiler rules (`directives`, `imports`, `hooks`, `components`, `types`, `jsx`).
- Add `useReducer`, `useControllableState`, `createPortal`, `React.Children`, `cloneElement`, `React.Fragment`, and `React.memo` unwrapping.
- Emit structured `CompileDiagnostic` JSON (`info | warning | error` with byte span / line / column).
- **Exit Gate:** 100% parity with current `@vela/shadcn-compiler` Vitest suite + new edge-case tests.

### Phase 3 — Native Addon (`napi-rs`) + WASM Fallback
- Expose `compileComponent(source: string, optionsJson: string): string` via `crates/vela-react-napi` and `crates/vela-react-wasm`.
- Update `packages/compiler/src/compile.ts` to prefer native `.node` addon, fall back to `.wasm`, and preserve the identical public TypeScript API (`compileShadcnComponent`, `createAdapterCompiler`, `velaShadcnPlugin`).
- Add GitHub Actions matrix build for prebuilt binaries (`darwin-arm64`, `linux-x64-gnu`, `win32-x64-msvc`) + WASM artifact.
- **Exit Gate:** Benchmark shows `compileShadcnComponent()` < 1ms/file; `pnpm verify` passes with native addon active.

### Phase 4 — Universal Runtime & CLI Integration
- Add `useControllableState`, `Children` helpers, `Portal` bridge, and `useReducer` shim to `@vela/shadcn-runtime`.
- Wire `vela-shadcn add <any-component>` and `velaShadcnPlugin()` to run the Rust core automatically during install and Vite dev/build.
- Add `vela-shadcn doctor` / `vela-shadcn audit` to report any unsupported third-party React dependencies before runtime.
- **Exit Gate:** Live CLI install of 30+ upstream `ui.shadcn.com` components compiles with zero `react` imports and passes `tsc --noEmit` + `@vela/compiler`.

### Phase 5 — World-Component E2E Stress Matrix
- Automated CI job compiling:
  1. Full upstream `ui.shadcn.com/r/styles/new-york-v4` catalog
  2. `@headlessui/react` & `react-aria-components` suites
  3. Real-world `designs.here` components
- Run `tsc --noEmit`, `@vela/compiler` (client + SSR), `e2e/app build`, `examples/dashboard build`, and Playwright + `@axe-core/playwright` WCAG 2.1 AA E2E tests.
- **Exit Gate:** Zero errors across `pnpm verify`, `pnpm test:e2e`, and `cargo test`.
