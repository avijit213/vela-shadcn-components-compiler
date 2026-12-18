import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { createSelect, type SelectController, type UiOption } from "vela/ui";
import { cn } from "../cn.ts";
import { useDismissableLayer } from "./shared.tsx";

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
  let rootRef: HTMLElement | undefined;
  useDismissableLayer(
    () => open(),
    () => open.set(false),
    () => rootRef,
  );
  return (
    <Provider context={SelectCtx} value={{ ctrl, open, options: props.options }}>
      <div
        ref={(el: HTMLElement) => {
          rootRef = el;
        }}
        data-slot="select"
        style="display:contents"
      >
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
