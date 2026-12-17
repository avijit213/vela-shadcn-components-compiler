import type { RegistryItem } from "./schema.ts";

/**
 * Built-in upstream-compatible shadcn/ui React/Radix TSX registry items.
 * Compiled into idiomatic Vela TSX by `@vela/shadcn-compiler`.
 */
export const BUILTIN_REGISTRY: Readonly<Record<string, RegistryItem>> = {
  button: {
    name: "button",
    type: "registry:ui",
    dependencies: ["class-variance-authority"],
    registryDependencies: [],
    files: [
      {
        path: "ui/button.tsx",
        type: "registry:ui",
        content: `"use client";
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90",
        outline: "border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-6",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, _ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);
`,
      },
    ],
  },
  badge: {
    name: "badge",
    type: "registry:ui",
    dependencies: ["class-variance-authority"],
    registryDependencies: [],
    files: [
      {
        path: "ui/badge.tsx",
        type: "registry:ui",
        content: `import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground",
        outline: "text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps extends React.ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}
`,
      },
    ],
  },
  card: {
    name: "card",
    type: "registry:ui",
    dependencies: [],
    registryDependencies: [],
    files: [
      {
        path: "ui/card.tsx",
        type: "registry:ui",
        content: `import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn("rounded-xl border border-border bg-card text-card-foreground shadow-sm", className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex flex-col gap-1.5 p-6", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="card-title" className={cn("font-semibold leading-none tracking-tight", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("p-6 pt-0", className)} {...props} />;
}
`,
      },
    ],
  },
  input: {
    name: "input",
    type: "registry:ui",
    dependencies: [],
    registryDependencies: [],
    files: [
      {
        path: "ui/input.tsx",
        type: "registry:ui",
        content: `import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.ComponentProps<"input"> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, _ref) => {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});
`,
      },
    ],
  },
  dialog: {
    name: "dialog",
    type: "registry:ui",
    dependencies: ["@radix-ui/react-dialog"],
    registryDependencies: [],
    files: [
      {
        path: "ui/dialog.tsx",
        type: "registry:ui",
        content: `"use client";
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@radix-ui/react-dialog";
`,
      },
    ],
  },
  tabs: {
    name: "tabs",
    type: "registry:ui",
    dependencies: ["@radix-ui/react-tabs"],
    registryDependencies: [],
    files: [
      {
        path: "ui/tabs.tsx",
        type: "registry:ui",
        content: `"use client";
export { Tabs, TabsContent, TabsList, TabsTrigger } from "@radix-ui/react-tabs";
`,
      },
    ],
  },
  accordion: {
    name: "accordion",
    type: "registry:ui",
    dependencies: ["@radix-ui/react-accordion"],
    registryDependencies: [],
    files: [
      {
        path: "ui/accordion.tsx",
        type: "registry:ui",
        content: `"use client";
export { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@radix-ui/react-accordion";
`,
      },
    ],
  },
  select: {
    name: "select",
    type: "registry:ui",
    dependencies: ["@radix-ui/react-select"],
    registryDependencies: [],
    files: [
      {
        path: "ui/select.tsx",
        type: "registry:ui",
        content: `"use client";
export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@radix-ui/react-select";
`,
      },
    ],
  },
  popover: {
    name: "popover",
    type: "registry:ui",
    dependencies: ["@radix-ui/react-popover"],
    registryDependencies: [],
    files: [
      {
        path: "ui/popover.tsx",
        type: "registry:ui",
        content: `"use client";
export { Popover, PopoverContent, PopoverTrigger } from "@radix-ui/react-popover";
`,
      },
    ],
  },
};
