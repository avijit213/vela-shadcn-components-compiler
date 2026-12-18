import type { ComponentsConfig } from "./schema.ts";

export type ThemePresetName = "zinc" | "slate" | "rose" | "blue" | "emerald";

interface ThemePalette {
  readonly primary: string;
  readonly primaryFg: string;
  readonly darkPrimary: string;
  readonly darkPrimaryFg: string;
  readonly ring: string;
}

export const THEME_PRESETS: Readonly<Record<ThemePresetName, ThemePalette>> = {
  zinc: {
    primary: "oklch(0.21 0.006 285.885)",
    primaryFg: "oklch(0.985 0 0)",
    darkPrimary: "oklch(0.92 0.004 286.32)",
    darkPrimaryFg: "oklch(0.21 0.006 285.885)",
    ring: "oklch(0.705 0.015 286.067)",
  },
  slate: {
    primary: "oklch(0.208 0.042 265.755)",
    primaryFg: "oklch(0.984 0.003 247.858)",
    darkPrimary: "oklch(0.929 0.013 255.508)",
    darkPrimaryFg: "oklch(0.208 0.042 265.755)",
    ring: "oklch(0.554 0.046 257.417)",
  },
  rose: {
    primary: "oklch(0.586 0.222 17.585)",
    primaryFg: "oklch(0.969 0.015 12.422)",
    darkPrimary: "oklch(0.645 0.246 16.439)",
    darkPrimaryFg: "oklch(0.969 0.015 12.422)",
    ring: "oklch(0.645 0.246 16.439)",
  },
  blue: {
    primary: "oklch(0.546 0.245 262.881)",
    primaryFg: "oklch(0.985 0 0)",
    darkPrimary: "oklch(0.623 0.214 259.815)",
    darkPrimaryFg: "oklch(0.145 0 0)",
    ring: "oklch(0.623 0.214 259.815)",
  },
  emerald: {
    primary: "oklch(0.596 0.145 163.225)",
    primaryFg: "oklch(0.985 0 0)",
    darkPrimary: "oklch(0.696 0.17 162.48)",
    darkPrimaryFg: "oklch(0.145 0 0)",
    ring: "oklch(0.696 0.17 162.48)",
  },
};

/**
 * Generates a shadcn-compatible `components.json` for a Vela + Tailwind v4 project.
 */
export function generateComponentsJson(config?: Partial<ComponentsConfig>): string {
  const full: ComponentsConfig = {
    style: config?.style ?? "new-york",
    tailwind: {
      css: config?.tailwind?.css ?? "src/styles/app.css",
      baseColor: config?.tailwind?.baseColor ?? "zinc",
      cssVariables: config?.tailwind?.cssVariables ?? true,
    },
    aliases: {
      components: config?.aliases?.components ?? "@/components",
      utils: config?.aliases?.utils ?? "@/lib/utils",
      ui: config?.aliases?.ui ?? "@/components/ui",
    },
  };
  return `${JSON.stringify(full, null, 2)}\n`;
}

/**
 * Generates Tailwind CSS v4 `@theme inline` tokens, semantic shadcn/ui CSS variables,
 * and `@starting-style` enter animations for `[data-state="open"]` overlays.
 */
export function generateShadcnThemeCss(preset: ThemePresetName = "zinc"): string {
  const p = THEME_PRESETS[preset];
  return `@import "tailwindcss";

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.141 0.005 285.823);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.141 0.005 285.823);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.141 0.005 285.823);
  --primary: ${p.primary};
  --primary-foreground: ${p.primaryFg};
  --secondary: oklch(0.967 0.001 286.375);
  --secondary-foreground: oklch(0.21 0.006 285.885);
  --muted: oklch(0.967 0.001 286.375);
  --muted-foreground: oklch(0.552 0.016 285.938);
  --accent: oklch(0.967 0.001 286.375);
  --accent-foreground: oklch(0.21 0.006 285.885);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.92 0.004 286.32);
  --input: oklch(0.92 0.004 286.32);
  --ring: ${p.ring};
  --radius: 0.625rem;
}

.dark {
  --background: oklch(0.141 0.005 285.823);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.21 0.006 285.885);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.21 0.006 285.885);
  --popover-foreground: oklch(0.985 0 0);
  --primary: ${p.darkPrimary};
  --primary-foreground: ${p.darkPrimaryFg};
  --secondary: oklch(0.274 0.006 286.033);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.274 0.006 286.033);
  --muted-foreground: oklch(0.705 0.015 286.067);
  --accent: oklch(0.274 0.006 286.033);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.552 0.016 285.938);
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}

[data-state="open"] {
  transition: opacity 150ms ease, transform 150ms ease;
  @starting-style {
    opacity: 0;
    transform: scale(0.98);
  }
}
`;
}
