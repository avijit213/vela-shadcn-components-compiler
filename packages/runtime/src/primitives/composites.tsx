import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { createToaster } from "vela/ui";
import { cn } from "../cn.ts";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "./dialog.tsx";
import type { CommonPrimitiveProps } from "./shared.tsx";

/* -------------------------------------------------------------------------- */
/*                               Sonner / Toast                               */
/* -------------------------------------------------------------------------- */

const globalToaster = createToaster({ maxVisible: 5 });

export interface ToastApi {
  (message: string): string;
  success(message: string): string;
  error(message: string): string;
  info(message: string): string;
  dismiss(id: string): void;
}

/** Sonner-compatible imperative toast API backed by `vela/ui`'s `createToaster`. */
export const toast: ToastApi = Object.assign(
  (message: string): string => globalToaster.push(message, "info", 4000),
  {
    success: (message: string): string => globalToaster.push(message, "success", 4000),
    error: (message: string): string => globalToaster.push(message, "error", 5000),
    info: (message: string): string => globalToaster.push(message, "info", 4000),
    dismiss: (id: string): void => globalToaster.dismiss(id),
  },
);

/** Accessible toast viewport compatible with `sonner`'s `<Toaster />`. */
export function Toaster(props: CommonPrimitiveProps): Child {
  return (
    <output
      aria-live="polite"
      data-slot="toaster"
      class={cn("fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2", props.class ?? props.className)}
    >
      {globalToaster.toasts().map((item) => (
        <div
          data-slot="toast"
          data-tone={item.tone}
          class="flex items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3 text-sm text-foreground shadow-lg"
        >
          <span>{item.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => globalToaster.dismiss(item.id)}
            class="text-xs text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      ))}
    </output>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Command (cmdk)                               */
/* -------------------------------------------------------------------------- */

const CommandQueryCtx = createContext<Signal<string> | null>(null);

/** Command palette root compatible with `cmdk`'s `<Command />`. */
export function Command(props: CommonPrimitiveProps): Child {
  const query = signal("");
  return (
    <Provider context={CommandQueryCtx} value={query}>
      <div
        data-slot="command"
        class={cn(
          "flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground",
          props.class ?? props.className,
        )}
      >
        {props.children}
      </div>
    </Provider>
  );
}

/** Search input filtering items inside {@link Command}. */
export function CommandInput(
  props: CommonPrimitiveProps & {
    readonly placeholder?: string | undefined;
    readonly value?: string | undefined;
  },
): Child {
  const query = useContext(CommandQueryCtx);
  return (
    <div data-slot="command-input-wrapper" class="flex h-9 items-center gap-2 border-b px-3">
      <input
        type="text"
        value={props.value ?? query?.() ?? ""}
        placeholder={props.placeholder ?? "Type a command or search..."}
        aria-label={props["aria-label"] ?? "Command search"}
        data-slot="command-input"
        onInput={(e: Event) => {
          if (e.currentTarget instanceof HTMLInputElement) {
            query?.set(e.currentTarget.value);
          }
        }}
        class={cn(
          "flex h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground",
          props.class ?? props.className,
        )}
      />
    </div>
  );
}

/** Scrollable list region inside {@link Command}. */
export function CommandList(props: CommonPrimitiveProps): Child {
  return (
    <div
      role="listbox"
      aria-label={props["aria-label"] ?? "Command suggestions"}
      data-slot="command-list"
      class={cn("max-h-[300px] overflow-y-auto p-1", props.class ?? props.className)}
    >
      {props.children}
    </div>
  );
}

/** Empty-state notice inside {@link CommandList}. */
export function CommandEmpty(props: CommonPrimitiveProps): Child {
  return (
    <div data-slot="command-empty" class={cn("py-6 text-center text-sm", props.class ?? props.className)}>
      {props.children}
    </div>
  );
}

/** Group of items inside {@link CommandList}. */
export function CommandGroup(
  props: CommonPrimitiveProps & { readonly heading?: string | undefined },
): Child {
  return (
    // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA listbox group
    <div
      role="group"
      data-slot="command-group"
      class={cn("overflow-hidden p-1 text-foreground", props.class ?? props.className)}
    >
      {props.heading ? (
        <div class="px-2 py-1.5 text-xs font-medium text-muted-foreground">{props.heading}</div>
      ) : null}
      {props.children}
    </div>
  );
}

/** Selectable item inside {@link CommandGroup}, filtered by the current query. */
export function CommandItem(
  props: CommonPrimitiveProps & {
    readonly value?: string | undefined;
    readonly onSelect?: ((value: string) => void) | undefined;
  },
): Child {
  const query = useContext(CommandQueryCtx);
  const label = props.value ?? (typeof props.children === "string" ? props.children : "");
  const isVisible = () => {
    const q = query?.().trim().toLowerCase() ?? "";
    if (!q) return true;
    return label.toLowerCase().includes(q);
  };
  return (
    <button
      type="button"
      role="option"
      aria-selected="false"
      hidden={isVisible() ? undefined : true}
      data-slot="command-item"
      onClick={() => props.onSelect?.(label)}
      class={cn(
        "flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </button>
  );
}

/** Visual separator inside {@link CommandList}. */
export function CommandSeparator(props: CommonPrimitiveProps): Child {
  return (
    <hr
      data-slot="command-separator"
      class={cn("-mx-1 my-1 h-px border-0 bg-border", props.class ?? props.className)}
    />
  );
}

/** Keyboard shortcut hint inside {@link CommandItem}. */
export function CommandShortcut(props: CommonPrimitiveProps): Child {
  return (
    <span
      data-slot="command-shortcut"
      class={cn("ml-auto text-xs tracking-widest text-muted-foreground", props.class ?? props.className)}
    >
      {props.children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                           Sheet & Drawer (vaul)                            */
/* -------------------------------------------------------------------------- */

export const Sheet = Dialog;
export const SheetTrigger = DialogTrigger;
export const SheetPortal = DialogPortal;
export const SheetOverlay = DialogOverlay;
export const SheetContent = DialogContent;
export const SheetHeader = DialogHeader;
export const SheetFooter = DialogFooter;
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;
export const SheetClose = DialogClose;

export const Drawer = Dialog;
export const DrawerTrigger = DialogTrigger;
export const DrawerPortal = DialogPortal;
export const DrawerOverlay = DialogOverlay;
export const DrawerContent = DialogContent;
export const DrawerHeader = DialogHeader;
export const DrawerFooter = DialogFooter;
export const DrawerTitle = DialogTitle;
export const DrawerDescription = DialogDescription;
export const DrawerClose = DialogClose;
