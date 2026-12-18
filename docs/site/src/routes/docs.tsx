import { type Child, signal } from "vela";

interface DocSection {
  readonly id: string;
  readonly group: string;
  readonly title: string;
  readonly summary: string;
  readonly code: string;
}

const SECTIONS: readonly DocSection[] = [
  {
    id: "getting-started",
    group: "Guide",
    title: "Getting Started",
    summary:
      "Initialize Tailwind v4 tokens, pick a palette, and install compiled shadcn/ui components into src/components/ui/.",
    code: `vela-shadcn init\nvela-shadcn theme blue\nvela-shadcn add button badge card input dialog tabs select`,
  },
  {
    id: "compiler-pipeline",
    group: "Guide",
    title: "Compiler Pipeline",
    summary:
      "Composable TypeScript AST rule pipeline transforming React hooks, forwardRef, ComponentProps, and JSX attrs into Vela TSX.",
    code: `import { compileShadcnComponent } from "@vela/shadcn-compiler";\n\nconst out = compileShadcnComponent(reactSource, { filename: "Button.tsx" });`,
  },
  {
    id: "open-schema",
    group: "Architecture",
    title: "Open Adapter Schema",
    summary:
      "Bring any React UI library (shadcn, Headless UI, React Aria, or your own) via a validated AdapterSchema JSON manifest.",
    code: `vela-shadcn compile ./Modal.tsx ./src/components/ui/Modal.tsx --adapter headlessui\nvela-shadcn schema validate ./adapter.schema.json\nvela-shadcn schema test ./adapter.schema.json`,
  },
  {
    id: "library-authoring",
    group: "Architecture",
    title: "Library Authoring",
    summary:
      "Scaffold a standalone Vela UI library package and build a static shadcn-compatible registry in dist/registry/.",
    code: `vela-shadcn lib create packages/my-ui --name @acme/vela-ui\nvela-shadcn lib build-registry packages/my-ui`,
  },
  {
    id: "components",
    group: "Reference",
    title: "Component Catalog",
    summary:
      "40+ zero-React primitives: Dialog, AlertDialog, Sheet, Drawer, Tabs, Accordion, Select, Switch, Checkbox, DropdownMenu, Command, Toaster, Calendar, Form, Carousel.",
    code: `import { Calendar, Command, Toaster, toast, useForm } from "@vela/shadcn-runtime";`,
  },
  {
    id: "cli",
    group: "Reference",
    title: "CLI Reference",
    summary:
      "Manage installation, diffs, upstream updates, theme presets, schema validation, and static registry builds.",
    code: `vela-shadcn init | add | compile | diff | update | theme | schema | lib`,
  },
];

const GROUPS = ["Guide", "Architecture", "Reference"] as const;

export default function DocsPage(): Child {
  const activeId = signal("getting-started");
  const current = () => SECTIONS.find((s) => s.id === activeId()) ?? SECTIONS[0];

  return (
    <div class="min-h-screen bg-[#07090f] text-[#f3f6fc]">
      <header class="border-b border-white/10">
        <div class="mx-auto flex max-w-[1120px] items-center justify-between px-6 py-4">
          <a href="/" class="flex items-center gap-2.5 text-sm font-semibold text-white">
            <span class="inline-flex size-6 items-center justify-center rounded-md bg-[#2563ff] text-xs font-bold">
              V
            </span>
            <span>Vela X shadcn Docs</span>
          </a>
          <div class="flex items-center gap-4 text-sm text-[#9aa6be]">
            <a href="/components" class="hover:text-white">
              Components (82)
            </a>
            <a href="/" class="hover:text-white">
              ← Back to Landing
            </a>
          </div>
        </div>
      </header>

      <div class="mx-auto grid max-w-[1120px] gap-10 px-6 py-10 md:grid-cols-[240px_1fr]">
        <aside>
          <nav class="dh-sidenav" aria-label="Documentation sections">
            {GROUPS.map((group) => (
              <div style="display:contents">
                <p>{group}</p>
                {SECTIONS.filter((s) => s.group === group).map((item) => (
                  <button
                    type="button"
                    aria-current={activeId() === item.id ? "page" : undefined}
                    onClick={() => activeId.set(item.id)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        <article class="space-y-6 rounded-2xl border border-white/10 bg-[#0d121d] p-8">
          <div class="space-y-2">
            <span class="text-xs font-semibold tracking-wider text-[#3b7bff] uppercase">
              {current()?.group}
            </span>
            <h1 class="text-3xl font-bold tracking-tight text-white">{current()?.title}</h1>
            <p class="text-base leading-relaxed text-[#9aa6be]">{current()?.summary}</p>
          </div>
          <pre class="overflow-x-auto rounded-xl border border-white/10 bg-[#07090f] p-4 font-mono text-xs leading-relaxed text-[#d9e3f8]">
            {current()?.code}
          </pre>
        </article>
      </div>
    </div>
  );
}
