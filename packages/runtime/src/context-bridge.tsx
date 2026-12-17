import {
  type Child,
  createContext,
  onCleanup,
  onMount,
  Provider,
  type Signal,
  signal,
  useContext,
} from "vela";
import {
  type AccordionController,
  createAccordion,
  createDialog,
  createFocusTrap,
  createPopover,
  createSelect,
  createTabs,
  type DialogController,
  type PopoverController,
  type SelectController,
  type TabsController,
  type UiOption,
} from "vela/ui";
import { cn } from "./cn.ts";

/* -------------------------------------------------------------------------- */
/*                                   Dialog                                   */
/* -------------------------------------------------------------------------- */

const DialogCtx = createContext<DialogController | null>(null);

/** Props for {@link Dialog}. */
export interface DialogRootProps {
  readonly open?: Signal<boolean> | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly children?: Child;
}

/**
 * Compound Dialog root sharing WAI-ARIA modal state via Vela context.
 *
 * @param props - Optional controlled `open` signal, `defaultOpen`, and children.
 * @returns Context provider wrapping dialog trigger and content.
 */
export function Dialog(props: DialogRootProps): Child {
  const openSig = props.open ?? signal(props.defaultOpen ?? false);
  const ctrl = createDialog({
    open: openSig,
    onClose: () => props.onOpenChange?.(false),
  });
  return (
    <Provider context={DialogCtx} value={ctrl}>
      <div data-slot="dialog" style="display:contents">
        {props.children}
      </div>
    </Provider>
  );
}

/** Trigger button opening the nearest {@link Dialog}. */
export function DialogTrigger(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(DialogCtx);
  return (
    <button
      type="button"
      data-slot="dialog-trigger"
      data-state={ctrl?.open() ? "open" : "closed"}
      class={props.class}
      onClick={() => ctrl?.show()}
    >
      {props.children}
    </button>
  );
}

/** Modal dialog content surface with Escape dismissal, `data-state`, and focus trapping. */
export function DialogContent(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(DialogCtx);
  let elRef: HTMLElement | undefined;

  onMount(() => {
    const onKey = (e: KeyboardEvent): void => ctrl?.onKeyDown(e);
    document.addEventListener("keydown", onKey);
    const untrap = elRef ? createFocusTrap(elRef) : undefined;
    onCleanup(() => {
      document.removeEventListener("keydown", onKey);
      untrap?.();
    });
  });

  return (
    <div
      ref={(el: HTMLElement) => {
        elRef = el;
      }}
      id={ctrl?.id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ctrl?.titleId}
      aria-describedby={ctrl?.descriptionId}
      data-slot="dialog-content"
      data-state={ctrl?.open() ? "open" : "closed"}
      hidden={ctrl ? !ctrl.open() : true}
      class={cn(
        "fixed top-1/2 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-background p-6 shadow-lg",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}

/** Header container for {@link DialogTitle} and {@link DialogDescription}. */
export function DialogHeader(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  return (
    <div data-slot="dialog-header" class={cn("flex flex-col gap-2 text-center sm:text-left", props.class)}>
      {props.children}
    </div>
  );
}

/** Accessible heading linked to `aria-labelledby` on {@link DialogContent}. */
export function DialogTitle(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(DialogCtx);
  return (
    <h2
      id={ctrl?.titleId}
      data-slot="dialog-title"
      class={cn("text-lg font-semibold leading-none", props.class)}
    >
      {props.children}
    </h2>
  );
}

/** Accessible description linked to `aria-describedby` on {@link DialogContent}. */
export function DialogDescription(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(DialogCtx);
  return (
    <p
      id={ctrl?.descriptionId}
      data-slot="dialog-description"
      class={cn("text-sm text-muted-foreground", props.class)}
    >
      {props.children}
    </p>
  );
}

/** Close button dismissing the nearest {@link Dialog}. */
export function DialogClose(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(DialogCtx);
  return (
    <button type="button" data-slot="dialog-close" class={props.class} onClick={() => ctrl?.close()}>
      {props.children}
    </button>
  );
}

/** Portal wrapper for {@link Dialog}. */
export function DialogPortal(props: { readonly children?: Child }): Child {
  return (
    <div data-slot="dialog-portal" style="display:contents">
      {props.children}
    </div>
  );
}

/** Backdrop overlay for {@link Dialog}. */
export function DialogOverlay(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(DialogCtx);
  return (
    <div
      data-slot="dialog-overlay"
      data-state={ctrl?.open() ? "open" : "closed"}
      class={cn("fixed inset-0 z-50 bg-black/50", props.class)}
    >
      {props.children}
    </div>
  );
}

/** Footer layout container for {@link Dialog}. */
export function DialogFooter(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  return (
    <div
      data-slot="dialog-footer"
      class={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", props.class)}
    >
      {props.children}
    </div>
  );
}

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
/*                                   Select                                   */
/* -------------------------------------------------------------------------- */

interface SelectBridge {
  readonly ctrl: SelectController;
  readonly open: Signal<boolean>;
  readonly options: readonly UiOption[];
}

const SelectCtx = createContext<SelectBridge | null>(null);

/** Compound Select root backed by `createSelect` with keyboard listbox navigation. */
export function Select(props: {
  readonly options: readonly UiOption[];
  readonly value?: Signal<string> | undefined;
  readonly defaultValue?: string | undefined;
  readonly children?: Child;
}): Child {
  const valSig = props.value ?? signal(props.defaultValue ?? props.options[0]?.value ?? "");
  const open = signal(false);
  const ctrl = createSelect({ options: props.options, value: valSig });
  return (
    <Provider context={SelectCtx} value={{ ctrl, open, options: props.options }}>
      <div data-slot="select" style="display:contents">
        {props.children}
      </div>
    </Provider>
  );
}

/** Select trigger button toggling the listbox dropdown. */
export function SelectTrigger(props: {
  readonly class?: string | undefined;
  readonly "aria-label"?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctx = useContext(SelectCtx);
  return (
    <button
      type="button"
      aria-label={props["aria-label"]}
      aria-haspopup="listbox"
      aria-expanded={ctx?.open() ? "true" : "false"}
      data-slot="select-trigger"
      data-state={ctx?.open() ? "open" : "closed"}
      onClick={() => ctx?.open.set(!ctx.open())}
      class={cn(
        "flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs",
        props.class,
      )}
    >
      {props.children}
    </button>
  );
}

/** Displays the currently selected label (or placeholder) inside {@link SelectTrigger}. */
export function SelectValue(props: { readonly placeholder?: string | undefined }): Child {
  const ctx = useContext(SelectCtx);
  const label = () => {
    const val = ctx?.ctrl.value();
    return ctx?.options.find((o) => o.value === val)?.label ?? props.placeholder ?? "";
  };
  return <span data-slot="select-value">{label()}</span>;
}

/** Listbox popup surface supporting `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`. */
export function SelectContent(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctx = useContext(SelectCtx);
  return (
    <div
      id={ctx?.ctrl.id}
      role="listbox"
      tabindex={0}
      hidden={ctx ? !ctx.open() : true}
      data-slot="select-content"
      data-state={ctx?.open() ? "open" : "closed"}
      onKeyDown={(e: KeyboardEvent) => {
        ctx?.ctrl.onKeyDown(e);
        if (e.key === "Enter" || e.key === "Escape") ctx?.open.set(false);
      }}
      class={cn("mt-1 rounded-md border bg-popover p-1 text-popover-foreground shadow-md", props.class)}
    >
      {props.children}
    </div>
  );
}

/** Selectable option item inside {@link SelectContent}. */
export function SelectItem(props: {
  readonly value: string;
  readonly disabled?: boolean | undefined;
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctx = useContext(SelectCtx);
  const isSelected = () => ctx?.ctrl.value() === props.value;
  return (
    <div
      role="option"
      tabIndex={props.disabled ? -1 : 0}
      aria-selected={isSelected() ? "true" : "false"}
      aria-disabled={props.disabled ? "true" : undefined}
      data-slot="select-item"
      data-state={isSelected() ? "checked" : "unchecked"}
      onClick={() => {
        if (props.disabled) return;
        ctx?.ctrl.choose(props.value);
        ctx?.open.set(false);
      }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (props.disabled) return;
          ctx?.ctrl.choose(props.value);
          ctx?.open.set(false);
        }
      }}
      class={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}

/** Option group container inside {@link SelectContent}. */
export function SelectGroup(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  return (
    // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA listbox option group
    <div role="group" data-slot="select-group" class={props.class}>
      {props.children}
    </div>
  );
}

/** Group label inside {@link SelectGroup}. */
export function SelectLabel(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  return (
    <div data-slot="select-label" class={cn("px-2 py-1.5 text-xs text-muted-foreground", props.class)}>
      {props.children}
    </div>
  );
}

/** Visual separator inside {@link SelectContent}. */
export function SelectSeparator(props: { readonly class?: string | undefined }): Child {
  return <hr data-slot="select-separator" class={cn("-mx-1 my-1 h-px border-0 bg-border", props.class)} />;
}

/** Scroll-up affordance for {@link SelectContent}. */
export function SelectScrollUpButton(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  return (
    <div
      data-slot="select-scroll-up-button"
      class={cn("flex cursor-default items-center justify-center py-1", props.class)}
    >
      {props.children}
    </div>
  );
}

/** Scroll-down affordance for {@link SelectContent}. */
export function SelectScrollDownButton(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  return (
    <div
      data-slot="select-scroll-down-button"
      class={cn("flex cursor-default items-center justify-center py-1", props.class)}
    >
      {props.children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Popover                                   */
/* -------------------------------------------------------------------------- */

const PopoverCtx = createContext<PopoverController | null>(null);

/** Compound Popover root backed by `createPopover`. */
export function Popover(props: {
  readonly open?: Signal<boolean> | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = createPopover({ open: props.open });
  return (
    <Provider context={PopoverCtx} value={ctrl}>
      <div data-slot="popover" style="display:contents">
        {props.children}
      </div>
    </Provider>
  );
}

/** Trigger button toggling the nearest {@link Popover}. */
export function PopoverTrigger(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(PopoverCtx);
  return (
    <button
      type="button"
      aria-expanded={ctrl?.open() ? "true" : "false"}
      aria-controls={ctrl?.panelId}
      data-slot="popover-trigger"
      data-state={ctrl?.open() ? "open" : "closed"}
      onClick={() => ctrl?.toggle()}
      class={props.class}
    >
      {props.children}
    </button>
  );
}

/** Floating popover panel shown when open. */
export function PopoverContent(props: {
  readonly class?: string | undefined;
  readonly children?: Child;
}): Child {
  const ctrl = useContext(PopoverCtx);
  return (
    <div
      id={ctrl?.panelId}
      hidden={ctrl ? !ctrl.open() : true}
      data-slot="popover-content"
      data-state={ctrl?.open() ? "open" : "closed"}
      class={cn(
        "z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}
