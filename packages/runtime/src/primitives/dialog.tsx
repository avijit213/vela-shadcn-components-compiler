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
import { createSlotComponent } from "./shared.tsx";

/** Props for {@link Dialog} and dialog-family roots (`AlertDialog`, `Sheet`, `Drawer`). */
export interface DialogRootProps {
  readonly open?: Signal<boolean> | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly children?: Child;
}

/**
 * Factory stamping out a complete accessible dialog family (`Root`, `Trigger`, `Portal`,
 * `Overlay`, `Content`, `Header`, `Footer`, `Title`, `Description`, `Close`) with an
 * isolated Vela context, `data-slot` prefix, ARIA role, and surface classes.
 */
export function createDialogFamily(config: {
  readonly slotPrefix: string;
  readonly role: "dialog" | "alertdialog";
  readonly contentClass: string;
}) {
  const Ctx = createContext<DialogController | null>(null);
  const { slotPrefix, role, contentClass } = config;

  function Root(props: DialogRootProps): Child {
    const openSig = props.open ?? signal(props.defaultOpen ?? false);
    const ctrl = createDialog({
      open: openSig,
      onClose: () => props.onOpenChange?.(false),
    });
    return (
      <Provider context={Ctx} value={ctrl}>
        <div data-slot={slotPrefix} style="display:contents">
          {props.children}
        </div>
      </Provider>
    );
  }

  function Trigger(props: { readonly class?: string | undefined; readonly children?: Child }): Child {
    const ctrl = useContext(Ctx);
    return (
      <button
        type="button"
        data-slot={`${slotPrefix}-trigger`}
        data-state={ctrl?.open() ? "open" : "closed"}
        class={props.class}
        onClick={() => ctrl?.show()}
      >
        {props.children}
      </button>
    );
  }

  function Content(props: { readonly class?: string | undefined; readonly children?: Child }): Child {
    const ctrl = useContext(Ctx);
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

    return role === "alertdialog" ? (
      <div
        ref={(el: HTMLElement) => {
          elRef = el;
        }}
        id={ctrl?.id}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={ctrl?.titleId}
        aria-describedby={ctrl?.descriptionId}
        data-slot={`${slotPrefix}-content`}
        data-state={ctrl?.open() ? "open" : "closed"}
        hidden={ctrl ? !ctrl.open() : true}
        class={cn(contentClass, props.class)}
      >
        {props.children}
      </div>
    ) : (
      <div
        ref={(el: HTMLElement) => {
          elRef = el;
        }}
        id={ctrl?.id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ctrl?.titleId}
        aria-describedby={ctrl?.descriptionId}
        data-slot={`${slotPrefix}-content`}
        data-state={ctrl?.open() ? "open" : "closed"}
        hidden={ctrl ? !ctrl.open() : true}
        class={cn(contentClass, props.class)}
      >
        {props.children}
      </div>
    );
  }

  function Title(props: { readonly class?: string | undefined; readonly children?: Child }): Child {
    const ctrl = useContext(Ctx);
    return (
      <h2
        id={ctrl?.titleId}
        data-slot={`${slotPrefix}-title`}
        class={cn("text-lg font-semibold leading-none", props.class)}
      >
        {props.children}
      </h2>
    );
  }

  function Description(props: { readonly class?: string | undefined; readonly children?: Child }): Child {
    const ctrl = useContext(Ctx);
    return (
      <p
        id={ctrl?.descriptionId}
        data-slot={`${slotPrefix}-description`}
        class={cn("text-sm text-muted-foreground", props.class)}
      >
        {props.children}
      </p>
    );
  }

  function Close(props: { readonly class?: string | undefined; readonly children?: Child }): Child {
    const ctrl = useContext(Ctx);
    return (
      <button
        type="button"
        data-slot={`${slotPrefix}-close`}
        class={props.class}
        onClick={() => ctrl?.close()}
      >
        {props.children}
      </button>
    );
  }

  function Portal(props: { readonly children?: Child }): Child {
    return (
      <div data-slot={`${slotPrefix}-portal`} style="display:contents">
        {props.children}
      </div>
    );
  }

  function Overlay(props: { readonly class?: string | undefined; readonly children?: Child }): Child {
    const ctrl = useContext(Ctx);
    return (
      <div
        data-slot={`${slotPrefix}-overlay`}
        data-state={ctrl?.open() ? "open" : "closed"}
        class={cn("fixed inset-0 z-50 bg-black/50", props.class)}
      >
        {props.children}
      </div>
    );
  }

  const Header = createSlotComponent(
    "div",
    `${slotPrefix}-header`,
    "flex flex-col gap-2 text-center sm:text-left",
  );
  const Footer = createSlotComponent(
    "div",
    `${slotPrefix}-footer`,
    "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  );

  return { Root, Trigger, Portal, Overlay, Content, Header, Footer, Title, Description, Close };
}

const dialogFamily = createDialogFamily({
  slotPrefix: "dialog",
  role: "dialog",
  contentClass:
    "fixed top-1/2 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-background p-6 shadow-lg",
});

export const Dialog = dialogFamily.Root;
export const DialogTrigger = dialogFamily.Trigger;
export const DialogPortal = dialogFamily.Portal;
export const DialogOverlay = dialogFamily.Overlay;
export const DialogContent = dialogFamily.Content;
export const DialogHeader = dialogFamily.Header;
export const DialogFooter = dialogFamily.Footer;
export const DialogTitle = dialogFamily.Title;
export const DialogDescription = dialogFamily.Description;
export const DialogClose = dialogFamily.Close;

const alertDialogFamily = createDialogFamily({
  slotPrefix: "alert-dialog",
  role: "alertdialog",
  contentClass:
    "fixed top-1/2 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-background p-6 shadow-lg",
});

export const AlertDialog = alertDialogFamily.Root;
export const AlertDialogTrigger = alertDialogFamily.Trigger;
export const AlertDialogPortal = alertDialogFamily.Portal;
export const AlertDialogOverlay = alertDialogFamily.Overlay;
export const AlertDialogContent = alertDialogFamily.Content;
export const AlertDialogHeader = alertDialogFamily.Header;
export const AlertDialogFooter = alertDialogFamily.Footer;
export const AlertDialogTitle = alertDialogFamily.Title;
export const AlertDialogDescription = alertDialogFamily.Description;
export const AlertDialogAction = alertDialogFamily.Close;
export const AlertDialogCancel = alertDialogFamily.Close;

const sheetFamily = createDialogFamily({
  slotPrefix: "sheet",
  role: "dialog",
  contentClass: "fixed inset-y-0 right-0 z-50 h-full w-3/4 max-w-sm border-l bg-background p-6 shadow-lg",
});

export const Sheet = sheetFamily.Root;
export const SheetTrigger = sheetFamily.Trigger;
export const SheetPortal = sheetFamily.Portal;
export const SheetOverlay = sheetFamily.Overlay;
export const SheetContent = sheetFamily.Content;
export const SheetHeader = sheetFamily.Header;
export const SheetFooter = sheetFamily.Footer;
export const SheetTitle = sheetFamily.Title;
export const SheetDescription = sheetFamily.Description;
export const SheetClose = sheetFamily.Close;

const drawerFamily = createDialogFamily({
  slotPrefix: "drawer",
  role: "dialog",
  contentClass: "fixed inset-x-0 bottom-0 z-50 rounded-t-xl border-t bg-background p-6 shadow-lg",
});

export const Drawer = drawerFamily.Root;
export const DrawerTrigger = drawerFamily.Trigger;
export const DrawerPortal = drawerFamily.Portal;
export const DrawerOverlay = drawerFamily.Overlay;
export const DrawerContent = drawerFamily.Content;
export const DrawerHeader = drawerFamily.Header;
export const DrawerFooter = drawerFamily.Footer;
export const DrawerTitle = drawerFamily.Title;
export const DrawerDescription = drawerFamily.Description;
export const DrawerClose = drawerFamily.Close;
