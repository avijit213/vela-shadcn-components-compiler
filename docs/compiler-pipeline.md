# Compiler Pipeline

`@vela/shadcn-compiler` transforms React/Radix/Base UI TSX into idiomatic Vela TSX via a composable AST rule pipeline (`packages/compiler/src/transforms/pipeline.ts`).

## AST Transform Rules

1. **Directives & Imports (`directives-and-imports.ts`)**
   - Strips `"use client"` / `"use server"` directives.
   - Removes `react`, `@radix-ui/react-*`, `@base-ui/react*`, `lucide-react`, `sonner`, `cmdk`, `vaul` imports and rewrites re-exports to `@vela/shadcn-runtime`.
2. **TypeScript Types (`types.ts` / `types-lower.ts`)**
   - `React.ComponentProps<"button">` → `ComponentProps<"button">`
   - `React.ComponentProps<typeof Primitive>` → `AnyComponentProps`
   - `React.HTMLAttributes<...>` / `ButtonHTMLAttributes` / `InputHTMLAttributes` → `ComponentProps<"div" | "button" | "input">`
   - `React.ReactNode` → `Child` (from `vela`)
   - `React.ElementRef<...>` → `HTMLElement`
3. **Hooks & State (`hooks-and-state.ts` / `hooks-lower.ts`)**
   - `const [x, setX] = useState(init)` → `const x = signal(init)` + `x()` reads + `x.set(...)` writes
   - `useMemo(fn, deps)` → `computed(fn)`
   - `useEffect(fn, [])` / `useLayoutEffect(fn, [])` → `onMount(fn)`
   - `useEffect(fn, [deps])` → `effect(fn)`
   - `useCallback(fn, deps)` → `fn`
   - `useRef(init)` → `{ current: init }`
   - `useId()` → `useStableId()`
   - `React.forwardRef<Ref, Props>((props, _ref) => ...)` → `(props: Props) => ...`
4. **JSX & Primitives (`jsx-and-primitives.ts`)**
   - `asChild ? Slot : "button"` → `asChild ? Slot : Primitive.button`
   - `className` → `class`, `htmlFor` → `for`, `onChange` → `onInput`, `tabIndex` → `tabindex`, `readOnly` → `readonly`
   - `<DialogPrimitive.Content>` / `<CommandPrimitive.Input>` → `<DialogContent>` / `<CommandInput>`

## Vite Compile-on-Import Plugin

```ts
import { velaShadcnPlugin } from "@vela/shadcn-compiler";
export default defineConfig({ plugins: [tailwindcss(), velaShadcnPlugin(), vela()] });
```
