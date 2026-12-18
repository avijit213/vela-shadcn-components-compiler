# vela-shadcn-components-compiler

Compiler, compatibility runtime, open adapter schema, and CLI for transforming React/Radix/Base UI/Headless UI/React Aria components into zero-VDOM, signal-driven **Vela TSX** components.

See [PLAN.md](PLAN.md) for the architecture and [examples/dashboard](examples/dashboard/README.md) for a full SaaS dashboard app.

---

## Quick Start: Using shadcn/ui Components in a Vela App

### 1. Initialize Tailwind v4 + `components.json`

```bash
pnpm exec vela-shadcn init
# Optional: pick a built-in color palette (zinc, slate, rose, blue, emerald)
pnpm exec vela-shadcn theme blue
```

### 2. Install & Compile Any shadcn/ui Component

```bash
# Built-in offline catalog or live fetch from ui.shadcn.com/r/styles/new-york-v4
pnpm exec vela-shadcn add button badge card input dialog tabs select accordion
```

Each installed component is automatically rewritten from React/Radix TSX into Vela TSX under `src/components/ui/`:
- `useState` → `signal`, `useMemo` → `computed`, `useEffect` → `onMount`/`effect`, `useId` → `useStableId`
- `React.forwardRef` unwrapped, `React.ComponentProps<"button">` → `ComponentProps<"button">`
- `className` → `class`, `htmlFor` → `for`, `onChange` → `onInput`
- `@radix-ui/react-*`, `lucide-react`, `sonner`, `cmdk`, `vaul` → `@vela/shadcn-runtime`

### 3. Use Compiled Components in a Vela Route

```tsx
import { signal } from "vela";
import { Toaster, toast } from "@vela/shadcn-runtime";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function SettingsPage() {
  const open = signal(false);

  return (
    <div class="space-y-6 p-6">
      <Dialog open={open}>
        <DialogTrigger class="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">
          Open Settings
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Workspace Settings</DialogTitle>
            <DialogDescription>Zero React runtime shipped to the browser.</DialogDescription>
          </DialogHeader>
          <div class="mt-4 flex justify-end gap-2">
            <DialogClose class="rounded-md border px-3 py-1.5 text-sm">Cancel</DialogClose>
            <Button
              onClick={() => {
                toast.success("Preferences saved");
                open.set(false);
              }}
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Toaster />
    </div>
  );
}
```

---

## Other Usage Modes

### Compile a Local React TSX File
```bash
pnpm exec vela-shadcn compile ./MyCard.tsx ./src/components/ui/my-card.tsx
```

### Compile-on-Import via Vite Plugin (`vite.config.ts`)
```ts
import tailwindcss from "@tailwindcss/vite";
import { velaShadcnPlugin } from "@vela/shadcn-compiler";
import { defineConfig } from "vite";
import { vela } from "vela/vite";

export default defineConfig({
  plugins: [tailwindcss(), velaShadcnPlugin(), vela({ aliases: { "@": "./src" } })],
});
```

### Use Another React UI Library (Open Adapter Schema)
```bash
# Built-in adapters: shadcn | headlessui | react-aria
pnpm exec vela-shadcn compile ./Modal.tsx ./src/components/ui/Modal.tsx --adapter headlessui
pnpm exec vela-shadcn schema validate ./my-adapter.schema.json
pnpm exec vela-shadcn schema test ./my-adapter.schema.json
```

### Build & Publish Your Own Vela UI Component Library
```bash
pnpm exec vela-shadcn lib create packages/my-vela-ui --name @acme/vela-ui
pnpm exec vela-shadcn lib build-registry packages/my-vela-ui
```

### Check & Update Installed Components
```bash
pnpm exec vela-shadcn diff button dialog
pnpm exec vela-shadcn update button dialog
```
