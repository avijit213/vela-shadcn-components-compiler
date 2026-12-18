import { type Child, signal } from "vela";
import { Badge } from "../components/dh/badge.tsx";
import { Button } from "../components/dh/button.tsx";
import { DH_CATALOG } from "../components/dh/catalog.ts";
import { DitherButton } from "../components/dh/dither-button.tsx";
import { DotMatrix } from "../components/dh/dot-matrix.tsx";
import { KeyChip } from "../components/dh/key-chip.tsx";
import { Notice } from "../components/dh/notice.tsx";
import { ProgressBar } from "../components/dh/progress-bar.tsx";
import { RimButton } from "../components/dh/rim-button.tsx";
import { SegmentedControl } from "../components/dh/segmented-control.tsx";
import { Skeleton } from "../components/dh/skeleton.tsx";
import { Spinner } from "../components/dh/spinner.tsx";
import { Status } from "../components/dh/status-dot.tsx";
import { Toggle } from "../components/dh/toggle.tsx";

export default function ComponentsShowcasePage(): Child {
  const query = signal("");
  const enabled = signal(true);
  const mode = signal("vela");

  const filtered = () => {
    const q = query().trim().toLowerCase();
    if (!q) return DH_CATALOG;
    return DH_CATALOG.filter(
      (item) =>
        item.slug.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q),
    );
  };

  return (
    <div class="min-h-screen bg-[#07090f] text-[#f3f6fc]">
      <header class="border-b border-white/10">
        <div class="mx-auto flex max-w-[1120px] items-center justify-between px-6 py-4">
          <a href="/" class="flex items-center gap-2.5 text-sm font-semibold text-white">
            <span class="inline-flex size-6 items-center justify-center rounded-md bg-[#2563ff] text-xs font-bold">
              V
            </span>
            <span>Vela X shadcn · designs.here ({DH_CATALOG.length} compiled)</span>
          </a>
          <div class="flex items-center gap-4 text-sm text-[#9aa6be]">
            <a href="/docs" class="hover:text-white">
              Docs
            </a>
            <a href="/" class="hover:text-white">
              ← Landing
            </a>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-[1120px] space-y-12 px-6 py-10">
        <section class="space-y-3">
          <h1 class="text-3xl font-bold tracking-tight text-white">
            {DH_CATALOG.length} designs.here Components Rebuilt in Vela
          </h1>
          <p class="max-w-2xl text-sm text-[#9aa6be]">
            Fetched from <code class="text-white">https://api.designs.here/mcp</code> and compiled through{" "}
            <code class="text-white">@vela/shadcn-compiler</code> into zero-React Vela TSX.
          </p>
        </section>

        <section class="grid gap-6 md:grid-cols-2">
          <div class="space-y-4 rounded-2xl border border-white/10 bg-[#0d121d] p-6">
            <h2 class="text-sm font-semibold text-white">Actions &amp; Status (Live Compiled)</h2>
            <div class="flex flex-wrap items-center gap-3">
              <Button>Solid Button</Button>
              <RimButton withArrow>Rim Button</RimButton>
              <DitherButton>Dither Button</DitherButton>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <Badge tone="neutral">Neutral</Badge>
              <Badge tone="green">Compiled</Badge>
              <Badge tone="blue">Zero React</Badge>
              <Status state="live">Live</Status>
              <KeyChip>⌘K</KeyChip>
            </div>
            <ProgressBar label="Build completion" value={88} />
          </div>

          <div class="space-y-4 rounded-2xl border border-white/10 bg-[#0d121d] p-6">
            <h2 class="text-sm font-semibold text-white">Controls, Loaders &amp; Notices</h2>
            <div class="flex flex-wrap items-center gap-4">
              <Toggle
                checked={enabled()}
                onChange={(v: boolean) => enabled.set(v)}
                label="Compiler active"
              />
              <SegmentedControl
                label="Target"
                value={mode()}
                onChange={(v: string) => mode.set(v)}
                options={[
                  { value: "vela", label: "Vela TSX" },
                  { value: "ssr", label: "Vela SSR" },
                ]}
              />
              <Spinner label="Compiling" />
              <DotMatrix kind="think" label="Thinking" />
            </div>
            <Notice kind="ok" title="Compiled 82 designs">
              All components under src/components/dh/ compiled cleanly.
            </Notice>
            <Skeleton lines={[40, 85, 60]} />
          </div>
        </section>

        <section class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <h2 class="text-xl font-semibold text-white">Full Compiled Catalog ({filtered().length})</h2>
            <input
              type="search"
              aria-label="Filter compiled components"
              placeholder="Search 82 components..."
              value={query()}
              onInput={(e: Event) => {
                if (e.currentTarget instanceof HTMLInputElement) {
                  query.set(e.currentTarget.value);
                }
              }}
              class="w-full max-w-xs rounded-lg border border-white/15 bg-[#0d121d] px-3 py-2 text-sm text-white placeholder:text-[#677389]"
            />
          </div>

          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered().map((item) => (
              <div class="rounded-xl border border-white/10 bg-[#0d121d] p-4">
                <div class="mb-1 flex items-center justify-between gap-2">
                  <span class="font-medium text-white">{item.title}</span>
                  <code class="rounded bg-white/5 px-2 py-0.5 font-mono text-[11px] text-[#9aa6be]">
                    {item.slug}.tsx
                  </code>
                </div>
                <p class="line-clamp-2 text-xs leading-relaxed text-[#9aa6be]">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
