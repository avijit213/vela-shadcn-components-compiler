import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { createPopover, type PopoverController } from "vela/ui";
import { cn } from "../cn.ts";
import { type CommonPrimitiveProps, useDismissableLayer } from "./shared.tsx";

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
  let rootRef: HTMLElement | undefined;
  useDismissableLayer(
    () => ctrl.open(),
    () => ctrl.close(),
    () => rootRef,
  );
  return (
    <Provider context={PopoverCtx} value={ctrl}>
      <div
        ref={(el: HTMLElement) => {
          rootRef = el;
        }}
        data-slot="popover"
        style="display:contents"
      >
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

/* -------------------------------------------------------------------------- */
/*                            Tooltip & HoverCard                             */
/* -------------------------------------------------------------------------- */

const HoverStateCtx = createContext<Signal<boolean> | null>(null);

/** Passthrough provider matching `@radix-ui/react-tooltip`'s `TooltipProvider`. */
export function TooltipProvider(props: { readonly children?: Child }): Child {
  return <>{props.children}</>;
}

function createHoverFloatingRoot(slot: string) {
  return function HoverRoot(props: CommonPrimitiveProps): Child {
    const open = signal(false);
    return (
      <Provider context={HoverStateCtx} value={open}>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: hover/focus container delegates to trigger */}
        <div
          data-slot={slot}
          class="relative inline-block"
          onMouseEnter={() => open.set(true)}
          onMouseLeave={() => open.set(false)}
          onFocusIn={() => open.set(true)}
          onFocusOut={() => open.set(false)}
        >
          {props.children}
        </div>
      </Provider>
    );
  };
}

export const Tooltip = createHoverFloatingRoot("tooltip");
export const HoverCard = createHoverFloatingRoot("hover-card");

/** Trigger wrapper for {@link Tooltip} and {@link HoverCard}. */
export function TooltipTrigger(props: CommonPrimitiveProps): Child {
  return (
    <span data-slot="tooltip-trigger" class={props.class ?? props.className}>
      {props.children}
    </span>
  );
}

/** Floating tooltip surface revealed on hover/focus. */
export function TooltipContent(props: CommonPrimitiveProps): Child {
  const open = useContext(HoverStateCtx);
  return (
    <div
      role="tooltip"
      data-slot="tooltip-content"
      hidden={open?.() ? undefined : true}
      class={cn(
        "z-50 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground shadow-md",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </div>
  );
}

export const HoverCardTrigger = TooltipTrigger;

/** Floating card surface revealed on hover/focus inside {@link HoverCard}. */
export function HoverCardContent(props: CommonPrimitiveProps): Child {
  const open = useContext(HoverStateCtx);
  return (
    <div
      data-slot="hover-card-content"
      hidden={open?.() ? undefined : true}
      class={cn(
        "z-50 w-64 rounded-md border bg-popover p-4 text-popover-foreground shadow-md",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </div>
  );
}
