import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { type AccordionController, createAccordion, createTabs, type TabsController } from "vela/ui";
import { cn } from "../cn.ts";
import type { CommonPrimitiveProps } from "./shared.tsx";

/* -------------------------------------------------------------------------- */
/*                                    Tabs                                    */
/* -------------------------------------------------------------------------- */

const TabsCtx = createContext<TabsController | null>(null);

/** Compound Tabs root sharing roving `tabIndex` and keyboard navigation via `vela/ui`. */
export function Tabs(props: {
  readonly itemIds: readonly string[];
  readonly defaultValue?: string | undefined;
  readonly value?: Signal<string> | undefined;
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = createTabs({
    itemIds: props.itemIds,
    activeId: props.value,
    defaultActiveId: props.defaultValue ?? props.itemIds[0],
  });
  return (
    <Provider context={TabsCtx} value={ctrl}>
      <div data-slot="tabs" class={cn("flex flex-col gap-2", props.class)}>
        {props.children}
      </div>
    </Provider>
  );
}

/** Tablist container handling `ArrowLeft` / `ArrowRight` / `Home` / `End` keyboard navigation. */
export function TabsList(props: { readonly class?: string | undefined; readonly children?: Child }): Child {
  const ctrl = useContext(TabsCtx);
  return (
    <div
      role="tablist"
      data-slot="tabs-list"
      onKeyDown={(e: KeyboardEvent) => ctrl?.onKeyDown(e)}
      class={cn(
        "inline-flex h-9 w-fit items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}

/** Individual tab button bound to a `value` inside {@link Tabs}. */
export function TabsTrigger(props: {
  readonly value: string;
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(TabsCtx);
  const tabProps = () => ctrl?.tabProps(props.value);
  const isActive = () => ctrl?.activeId() === props.value;
  return (
    <button
      id={tabProps()?.id}
      type="button"
      role="tab"
      tabindex={tabProps()?.tabIndex ?? -1}
      aria-selected={tabProps()?.["aria-selected"] ?? "false"}
      aria-controls={tabProps()?.["aria-controls"]}
      data-slot="tabs-trigger"
      data-state={isActive() ? "active" : "inactive"}
      onClick={() => ctrl?.select(props.value)}
      class={cn(
        "inline-flex items-center justify-center rounded-md px-3 py-1 text-sm font-medium transition data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm",
        props.class,
      )}
    >
      {props.children}
    </button>
  );
}

/** Tab panel shown when its `value` matches the active tab in {@link Tabs}. */
export function TabsContent(props: {
  readonly value: string;
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(TabsCtx);
  const panelProps = () => ctrl?.panelProps(props.value);
  const isActive = () => ctrl?.activeId() === props.value;
  return (
    <div
      id={panelProps()?.id}
      role="tabpanel"
      aria-labelledby={panelProps()?.["aria-labelledby"]}
      hidden={panelProps()?.hidden ?? true}
      data-slot="tabs-content"
      data-state={isActive() ? "active" : "inactive"}
      class={cn("mt-2 outline-none", props.class)}
    >
      {props.children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Accordion                                  */
/* -------------------------------------------------------------------------- */

const AccordionCtx = createContext<AccordionController | null>(null);
const AccordionItemCtx = createContext<string>("");

/** Compound Accordion root backed by `createAccordion`. */
export function Accordion(props: {
  readonly defaultValue?: string | null | undefined;
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = createAccordion({ defaultOpenId: props.defaultValue ?? null });
  return (
    <Provider context={AccordionCtx} value={ctrl}>
      <div data-slot="accordion" class={cn("w-full", props.class)}>
        {props.children}
      </div>
    </Provider>
  );
}

/** Single collapsible section inside {@link Accordion}. */
export function AccordionItem(props: {
  readonly value: string;
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(AccordionCtx);
  const isOpen = () => ctrl?.openId() === props.value;
  return (
    <Provider context={AccordionItemCtx} value={props.value}>
      <div
        data-slot="accordion-item"
        data-state={isOpen() ? "open" : "closed"}
        class={cn("border-b border-border", props.class)}
      >
        {props.children}
      </div>
    </Provider>
  );
}

/** Disclosure button toggling the enclosing {@link AccordionItem}. */
export function AccordionTrigger(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(AccordionCtx);
  const itemValue = useContext(AccordionItemCtx);
  const tp = () => ctrl?.triggerProps(itemValue);
  const isOpen = () => ctrl?.openId() === itemValue;
  return (
    <button
      id={tp()?.id}
      type="button"
      aria-expanded={tp()?.["aria-expanded"] ?? "false"}
      aria-controls={tp()?.["aria-controls"]}
      data-slot="accordion-trigger"
      data-state={isOpen() ? "open" : "closed"}
      onClick={() => ctrl?.toggle(itemValue)}
      class={cn("flex w-full items-center justify-between py-4 text-left text-sm font-medium", props.class)}
    >
      {props.children}
    </button>
  );
}

/** Collapsible region revealed when its {@link AccordionItem} is open. */
export function AccordionContent(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(AccordionCtx);
  const itemValue = useContext(AccordionItemCtx);
  const pp = () => ctrl?.panelProps(itemValue);
  const isOpen = () => ctrl?.openId() === itemValue;
  return (
    <section
      id={pp()?.id}
      aria-labelledby={pp()?.["aria-labelledby"]}
      hidden={pp()?.hidden ?? true}
      data-slot="accordion-content"
      data-state={isOpen() ? "open" : "closed"}
      class={cn("pb-4 text-sm text-muted-foreground", props.class)}
    >
      {props.children}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Collapsible                                 */
/* -------------------------------------------------------------------------- */

const CollapsibleCtx = createContext<Signal<boolean> | null>(null);

/** Collapsible disclosure root compatible with `@radix-ui/react-collapsible`. */
export function Collapsible(
  props: CommonPrimitiveProps & {
    readonly open?: boolean | undefined;
    readonly defaultOpen?: boolean | undefined;
  },
): Child {
  const open = signal(props.open ?? props.defaultOpen ?? false);
  return (
    <Provider context={CollapsibleCtx} value={open}>
      <div
        data-slot="collapsible"
        data-state={open() ? "open" : "closed"}
        class={props.class ?? props.className}
      >
        {props.children}
      </div>
    </Provider>
  );
}

/** Toggle trigger for {@link Collapsible}. */
export function CollapsibleTrigger(props: CommonPrimitiveProps): Child {
  const open = useContext(CollapsibleCtx);
  return (
    <button
      type="button"
      aria-expanded={open?.() ? "true" : "false"}
      data-slot="collapsible-trigger"
      onClick={() => open?.set(!open())}
      class={props.class ?? props.className}
    >
      {props.children}
    </button>
  );
}

/** Collapsible body revealed when {@link Collapsible} is open. */
export function CollapsibleContent(props: CommonPrimitiveProps): Child {
  const open = useContext(CollapsibleCtx);
  return (
    <div
      data-slot="collapsible-content"
      data-state={open?.() ? "open" : "closed"}
      hidden={open?.() ? undefined : true}
      class={props.class ?? props.className}
    >
      {props.children}
    </div>
  );
}
