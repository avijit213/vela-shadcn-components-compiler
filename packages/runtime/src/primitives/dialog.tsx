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
import { createDialog, createFocusTrap, type DialogController } from "vela/ui";
import { cn } from "../cn.ts";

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

export const AlertDialog = Dialog;
export const AlertDialogTrigger = DialogTrigger;
export const AlertDialogPortal = DialogPortal;
export const AlertDialogOverlay = DialogOverlay;
export const AlertDialogContent = DialogContent;
export const AlertDialogHeader = DialogHeader;
export const AlertDialogFooter = DialogFooter;
export const AlertDialogTitle = DialogTitle;
export const AlertDialogDescription = DialogDescription;
export const AlertDialogAction = DialogClose;
export const AlertDialogCancel = DialogClose;
