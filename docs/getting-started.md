# Getting Started with Vela X shadcn

Install, compile, and run **shadcn/ui** components in any Vela + Tailwind CSS v4 app with **zero React runtime** shipped to the browser.

## 1. Initialize Your Project

```bash
pnpm exec vela-shadcn init
pnpm exec vela-shadcn theme blue
```

This creates:
- `components.json` — shadcn-compatible configuration
- `src/lib/utils.ts` — exports `cn()` from `@vela/shadcn-runtime`
- `src/styles/app.css` — Tailwind v4 `@theme inline` tokens and `@starting-style` overlay transitions

## 2. Install & Compile Any Component

```bash
pnpm exec vela-shadcn add button badge card input dialog tabs select accordion
```

Components are resolved from the built-in catalog or fetched live from `https://ui.shadcn.com/r/styles/new-york-v4`, compiled to Vela TSX, and written to `src/components/ui/`.

## 3. Use in a Vela Route

```tsx
import { signal } from "vela";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function SettingsPage() {
  const open = signal(false);
  return (
    <Dialog open={open}>
      <DialogTrigger class="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">
        Open Settings
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Workspace Settings</DialogTitle>
        </DialogHeader>
        <Button onClick={() => open.set(false)}>Done</Button>
      </DialogContent>
    </Dialog>
  );
}
```

## 4. Keep Components Updated

```bash
pnpm exec vela-shadcn diff button dialog
pnpm exec vela-shadcn update button dialog
```
