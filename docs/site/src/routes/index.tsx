import { type Child, signal } from "vela";

const REACT_SNIPPET = `"use client";
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

export function SettingsDialog() {
  const [open, setOpen] = React.useState(false);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger className="px-4 py-2">
        Settings
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Content className="p-6">
        <DialogPrimitive.Title>Preferences</DialogPrimitive.Title>
      </DialogPrimitive.Content>
    </DialogPrimitive.Root>
  );
}`;

const VELA_SNIPPET = `import { signal } from "vela";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@vela/shadcn-runtime";

export function SettingsDialog() {
  const open = signal(false);
  return (
    <Dialog open={open()} onOpenChange={(v) => open.set(v)}>
      <DialogTrigger class="px-4 py-2">
        Settings
      </DialogTrigger>
      <DialogContent class="p-6">
        <DialogTitle>Preferences</DialogTitle>
      </DialogContent>
    </Dialog>
  );
}`;

const FEATURES = [
  {
    title: "Zero React Runtime",
    desc: "Every React, Radix UI, Headless UI, and Lucide import is rewritten to native Vela signals and vela/ui primitives.",
  },
  {
    title: "AST Hook Lowering",
    desc: "Automatically lowers useState, useMemo, useEffect, useLayoutEffect, useCallback, useRef, useId, and forwardRef.",
  },
  {
    title: "40+ Bridged Components",
    desc: "Dialog, Tabs, Select, Accordion, Switch, Checkbox, DropdownMenu, Command, Toaster, Calendar, Form, and Carousel.",
  },
  {
    title: "Open Adapter Schema",
    desc: "Swap or extend declarative JSON adapters for shadcn/ui, Headless UI, React Aria, or your own design system.",
  },
  {
    title: "Tailwind v4 Native",
    desc: "Generates @theme inline CSS tokens, 5 color presets, and @starting-style enter transitions out of the box.",
  },
  {
    title: "Library Authoring CLI",
    desc: "Scaffold standalone Vela UI packages and compile static shadcn-compatible registries with one command.",
  },
] as const;

export default function LandingPage(): Child {
  const tab = signal<"vela" | "react">("vela");

  return (
    <div>
      <section class="dh-grid">
        <div class="dh-grid-inner">
          <header class="dh-grid-nav">
            <a href="/" class="flex items-center gap-2.5 text-base font-semibold tracking-tight text-white">
              <span class="inline-flex size-7 items-center justify-center rounded-lg bg-[#2563ff] text-xs font-bold">
                V
              </span>
              <span>Vela X shadcn</span>
            </a>
            <nav aria-label="Primary">
              <a href="#features">Features</a>
              <a href="/docs">Docs</a>
              <a href="/docs?section=open-schema">Open Schema</a>
            </nav>
            <a class="dh-rim-btn" href="/docs">
              Read Docs →
            </a>
          </header>

          <div class="grid items-center gap-10 lg:grid-cols-2">
            <div class="space-y-6">
              <span class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#9aa6be]">
                Zero VDOM · Signal-Driven · Open Adapter Schema
              </span>
              <h1 class="text-4xl font-bold tracking-tight text-white sm:text-5xl">
                Every shadcn/ui component, compiled natively for Vela.
              </h1>
              <p class="max-w-xl text-base leading-relaxed text-[#9aa6be]">
                Install any shadcn/ui, Radix, Headless UI, or React Aria component via CLI or Vite plugin
                and emit clean, accessible Vela TSX with zero React shipped to the browser.
              </p>
              <div class="flex flex-wrap items-center gap-3">
                <a class="dh-rim-btn" href="/docs">
                  Get Started →
                </a>
                <code class="dh-ghost-btn font-mono text-xs">npx vela-shadcn add button dialog tabs</code>
              </div>
            </div>

            <div class="rounded-2xl border border-white/10 bg-[#0d121d] p-4 shadow-2xl">
              <div class="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
                <span class="font-mono text-xs text-[#9aa6be]">SettingsDialog.tsx</span>
                <div class="flex gap-1 rounded-lg bg-white/5 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => tab.set("react")}
                    class={
                      tab() === "react"
                        ? "rounded-md bg-white/15 px-2.5 py-1 font-medium text-white"
                        : "px-2.5 py-1 text-[#9aa6be]"
                    }
                  >
                    React Input
                  </button>
                  <button
                    type="button"
                    onClick={() => tab.set("vela")}
                    class={
                      tab() === "vela"
                        ? "rounded-md bg-[#2563ff] px-2.5 py-1 font-medium text-white"
                        : "px-2.5 py-1 text-[#9aa6be]"
                    }
                  >
                    Vela Output
                  </button>
                </div>
              </div>
              <pre class="overflow-x-auto font-mono text-xs leading-relaxed text-[#d9e3f8]">
                {tab() === "vela" ? VELA_SNIPPET : REACT_SNIPPET}
              </pre>
            </div>
          </div>
        </div>
      </section>

      <section id="features" class="mx-auto max-w-[1120px] px-6 py-20">
        <div class="mb-10 max-w-2xl space-y-2">
          <h2 class="text-2xl font-bold tracking-tight text-white">
            Built for full-stack Vela apps &amp; UI authors
          </h2>
          <p class="text-sm text-[#9aa6be]">
            Compile upstream registries on install, transform raw JSX on import, or publish your own Vela
            component library.
          </p>
        </div>
        <div class="dh-features">
          {FEATURES.map((f) => (
            <article class="dh-feature-card space-y-2">
              <h3 class="text-base font-semibold text-white">{f.title}</h3>
              <p class="text-sm leading-relaxed text-[#9aa6be]">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <footer class="mx-auto max-w-[1120px] px-6 pb-16">
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0d121d] p-8">
          <div>
            <h2 class="text-xl font-semibold text-white">Ready to compile your UI stack?</h2>
            <p class="text-sm text-[#9aa6be]">
              Explore the full documentation, schema spec, and CLI commands.
            </p>
          </div>
          <a class="dh-rim-btn" href="/docs">
            Open Documentation →
          </a>
        </div>
      </footer>
    </div>
  );
}
