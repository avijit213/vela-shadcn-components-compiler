import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { cn } from "./cn.ts";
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
} from "./context-bridge.tsx";

export interface CommonPrimitiveProps {
  readonly class?: string | undefined;
  readonly className?: string | undefined;
  readonly children?: Child;
  readonly id?: string | undefined;
  readonly "aria-label"?: string | undefined;
  readonly "data-slot"?: string | undefined;
}

/* -------------------------------------------------------------------------- */
/*                    Label, Separator, Progress, AspectRatio                 */
/* -------------------------------------------------------------------------- */

/** Accessible `<label>` primitive compatible with `@radix-ui/react-label`. */
export function Label(
  props: CommonPrimitiveProps & {
    readonly for?: string | undefined;
    readonly htmlFor?: string | undefined;
  },
): Child {
  return (
    <label
      for={props.for ?? props.htmlFor}
      data-slot={props["data-slot"] ?? "label"}
      class={cn("text-sm leading-none font-medium select-none", props.class ?? props.className)}
    >
      {props.children}
    </label>
  );
}

/** Accessible separator primitive compatible with `@radix-ui/react-separator`. */
export function Separator(
  props: CommonPrimitiveProps & {
    readonly orientation?: "horizontal" | "vertical" | undefined;
    readonly decorative?: boolean | undefined;
  },
): Child {
  const orientation = props.orientation ?? "horizontal";
  if (props.decorative) {
    return (
      <div
        role="none"
        data-slot={props["data-slot"] ?? "separator"}
        data-orientation={orientation}
        class={cn(
          "shrink-0 bg-border",
          orientation === "horizontal" ? "h-px w-full" : "h-full w-px",
          props.class ?? props.className,
        )}
      />
    );
  }
  return (
    <hr
      aria-orientation={orientation}
      data-slot={props["data-slot"] ?? "separator"}
      data-orientation={orientation}
      class={cn(
        "shrink-0 border-0 bg-border",
        orientation === "horizontal" ? "h-px w-full" : "h-full w-px",
        props.class ?? props.className,
      )}
    />
  );
}

/** Accessible progress bar primitive compatible with `@radix-ui/react-progress`. */
export function Progress(
  props: CommonPrimitiveProps & { readonly value?: number | undefined; readonly max?: number | undefined },
): Child {
  const max = props.max ?? 100;
  const pct = Math.max(0, Math.min(100, ((props.value ?? 0) / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={props.value ?? 0}
      data-slot={props["data-slot"] ?? "progress"}
      class={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
        props.class ?? props.className,
      )}
    >
      <div class="h-full bg-primary transition-all" style={`width: ${pct}%`} />
      {props.children}
    </div>
  );
}

/** Aspect-ratio box primitive compatible with `@radix-ui/react-aspect-ratio`. */
export function AspectRatio(props: CommonPrimitiveProps & { readonly ratio?: number | undefined }): Child {
  const ratio = props.ratio ?? 1;
  return (
    <div
      data-slot={props["data-slot"] ?? "aspect-ratio"}
      style={`position: relative; width: 100%; aspect-ratio: ${ratio};`}
      class={props.class ?? props.className}
    >
      {props.children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Avatar                                   */
/* -------------------------------------------------------------------------- */

const AvatarLoadedCtx = createContext<Signal<boolean> | null>(null);

export function Avatar(props: CommonPrimitiveProps): Child {
  const loaded = signal(true);
  return (
    <Provider context={AvatarLoadedCtx} value={loaded}>
      <span
        data-slot={props["data-slot"] ?? "avatar"}
        class={cn(
          "relative flex size-8 shrink-0 overflow-hidden rounded-full",
          props.class ?? props.className,
        )}
      >
        {props.children}
      </span>
    </Provider>
  );
}

export function AvatarImage(
  props: CommonPrimitiveProps & { readonly src?: string | undefined; readonly alt?: string | undefined },
): Child {
  const loaded = useContext(AvatarLoadedCtx);
  return (
    <img
      src={props.src}
      alt={props.alt ?? ""}
      data-slot={props["data-slot"] ?? "avatar-image"}
      onLoad={() => loaded?.set(true)}
      onError={() => loaded?.set(false)}
      class={cn("aspect-square size-full object-cover", props.class ?? props.className)}
    />
  );
}

export function AvatarFallback(props: CommonPrimitiveProps): Child {
  return (
    <span
      data-slot={props["data-slot"] ?? "avatar-fallback"}
      class={cn(
        "flex size-full items-center justify-center rounded-full bg-muted",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                    Switch, Checkbox, RadioGroup, Slider, Toggle            */
/* -------------------------------------------------------------------------- */

export function Switch(
  props: CommonPrimitiveProps & {
    readonly checked?: boolean | undefined;
    readonly defaultChecked?: boolean | undefined;
    readonly disabled?: boolean | undefined;
    readonly onCheckedChange?: ((checked: boolean) => void) | undefined;
  },
): Child {
  const internal = signal(props.checked ?? props.defaultChecked ?? false);
  const isChecked = () => (props.checked !== undefined ? props.checked : internal());
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isChecked() ? "true" : "false"}
      aria-label={props["aria-label"]}
      disabled={props.disabled}
      data-slot={props["data-slot"] ?? "switch"}
      data-state={isChecked() ? "checked" : "unchecked"}
      onClick={() => {
        if (props.disabled) return;
        const next = !isChecked();
        internal.set(next);
        props.onCheckedChange?.(next);
      }}
      class={cn(
        "inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </button>
  );
}

export function Checkbox(
  props: CommonPrimitiveProps & {
    readonly checked?: boolean | "indeterminate" | undefined;
    readonly defaultChecked?: boolean | undefined;
    readonly disabled?: boolean | undefined;
    readonly onCheckedChange?: ((checked: boolean) => void) | undefined;
  },
): Child {
  const internal = signal(props.checked === true || props.defaultChecked === true);
  const isChecked = () => (props.checked !== undefined ? props.checked === true : internal());
  return (
    // biome-ignore lint/a11y/useSemanticElements: Radix-compatible button-backed checkbox primitive
    <button
      type="button"
      role="checkbox"
      aria-checked={props.checked === "indeterminate" ? "mixed" : isChecked() ? "true" : "false"}
      aria-label={props["aria-label"]}
      disabled={props.disabled}
      data-slot={props["data-slot"] ?? "checkbox"}
      data-state={
        props.checked === "indeterminate" ? "indeterminate" : isChecked() ? "checked" : "unchecked"
      }
      onClick={() => {
        if (props.disabled) return;
        const next = !isChecked();
        internal.set(next);
        props.onCheckedChange?.(next);
      }}
      class={cn(
        "peer size-4 shrink-0 rounded-[4px] border border-input shadow-xs",
        props.class ?? props.className,
      )}
    >
      {isChecked() ? props.children : null}
    </button>
  );
}

const RadioCtx = createContext<{
  value: () => string;
  select: (v: string) => void;
} | null>(null);

export function RadioGroup(
  props: CommonPrimitiveProps & {
    readonly value?: string | undefined;
    readonly defaultValue?: string | undefined;
    readonly onValueChange?: ((value: string) => void) | undefined;
  },
): Child {
  const internal = signal(props.value ?? props.defaultValue ?? "");
  const ctx = {
    value: () => (props.value !== undefined ? props.value : internal()),
    select: (v: string) => {
      internal.set(v);
      props.onValueChange?.(v);
    },
  };
  return (
    <Provider context={RadioCtx} value={ctx}>
      <div
        role="radiogroup"
        data-slot={props["data-slot"] ?? "radio-group"}
        class={cn("grid gap-3", props.class ?? props.className)}
      >
        {props.children}
      </div>
    </Provider>
  );
}

export function RadioGroupItem(
  props: CommonPrimitiveProps & { readonly value: string; readonly disabled?: boolean | undefined },
): Child {
  const ctx = useContext(RadioCtx);
  const checked = () => ctx?.value() === props.value;
  return (
    // biome-ignore lint/a11y/useSemanticElements: Radix-compatible button-backed radio primitive
    <button
      type="button"
      role="radio"
      aria-checked={checked() ? "true" : "false"}
      aria-label={props["aria-label"]}
      disabled={props.disabled}
      data-slot={props["data-slot"] ?? "radio-group-item"}
      data-state={checked() ? "checked" : "unchecked"}
      onClick={() => !props.disabled && ctx?.select(props.value)}
      class={cn(
        "aspect-square size-4 shrink-0 rounded-full border border-input shadow-xs",
        props.class ?? props.className,
      )}
    >
      {checked() ? props.children : null}
    </button>
  );
}

export function Slider(
  props: CommonPrimitiveProps & {
    readonly value?: readonly number[] | undefined;
    readonly defaultValue?: readonly number[] | undefined;
    readonly min?: number | undefined;
    readonly max?: number | undefined;
    readonly step?: number | undefined;
    readonly onValueChange?: ((value: number[]) => void) | undefined;
  },
): Child {
  const internal = signal(props.value?.[0] ?? props.defaultValue?.[0] ?? 0);
  const current = () => props.value?.[0] ?? internal();
  return (
    <input
      type="range"
      min={props.min ?? 0}
      max={props.max ?? 100}
      step={props.step ?? 1}
      value={String(current())}
      aria-label={props["aria-label"] ?? "Slider"}
      data-slot={props["data-slot"] ?? "slider"}
      onInput={(e: Event) => {
        const target = e.currentTarget;
        if (target instanceof HTMLInputElement) {
          const next = Number(target.value);
          internal.set(next);
          props.onValueChange?.([next]);
        }
      }}
      class={cn("w-full accent-primary", props.class ?? props.className)}
    />
  );
}

export function Toggle(
  props: CommonPrimitiveProps & {
    readonly pressed?: boolean | undefined;
    readonly defaultPressed?: boolean | undefined;
    readonly onPressedChange?: ((pressed: boolean) => void) | undefined;
  },
): Child {
  const internal = signal(props.pressed ?? props.defaultPressed ?? false);
  const isPressed = () => (props.pressed !== undefined ? props.pressed : internal());
  return (
    <button
      type="button"
      aria-pressed={isPressed() ? "true" : "false"}
      aria-label={props["aria-label"]}
      data-slot={props["data-slot"] ?? "toggle"}
      data-state={isPressed() ? "on" : "off"}
      onClick={() => {
        const next = !isPressed();
        internal.set(next);
        props.onPressedChange?.(next);
      }}
      class={cn(
        "inline-flex items-center justify-center rounded-md text-sm font-medium",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </button>
  );
}

const ToggleGroupCtx = createContext<{ value: () => string; toggle: (v: string) => void } | null>(null);

export function ToggleGroup(
  props: CommonPrimitiveProps & {
    readonly value?: string | undefined;
    readonly defaultValue?: string | undefined;
    readonly onValueChange?: ((value: string) => void) | undefined;
  },
): Child {
  const internal = signal(props.value ?? props.defaultValue ?? "");
  const ctx = {
    value: () => (props.value !== undefined ? props.value : internal()),
    toggle: (v: string) => {
      internal.set(v);
      props.onValueChange?.(v);
    },
  };
  return (
    <Provider context={ToggleGroupCtx} value={ctx}>
      {/* biome-ignore lint/a11y/useSemanticElements: Radix-compatible toggle group */}
      <div
        role="group"
        data-slot={props["data-slot"] ?? "toggle-group"}
        class={cn("flex items-center gap-1", props.class ?? props.className)}
      >
        {props.children}
      </div>
    </Provider>
  );
}

export function ToggleGroupItem(props: CommonPrimitiveProps & { readonly value: string }): Child {
  const ctx = useContext(ToggleGroupCtx);
  const active = () => ctx?.value() === props.value;
  return (
    <button
      type="button"
      aria-pressed={active() ? "true" : "false"}
      data-slot={props["data-slot"] ?? "toggle-group-item"}
      data-state={active() ? "on" : "off"}
      onClick={() => ctx?.toggle(props.value)}
      class={cn(
        "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*                          Collapsible & ScrollArea                          */
/* -------------------------------------------------------------------------- */

const CollapsibleCtx = createContext<Signal<boolean> | null>(null);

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

export function ScrollArea(props: CommonPrimitiveProps): Child {
  return (
    <div data-slot="scroll-area" class={cn("relative overflow-auto", props.class ?? props.className)}>
      {props.children}
    </div>
  );
}

export function ScrollBar(props: CommonPrimitiveProps): Child {
  return (
    <div
      data-slot="scroll-area-scrollbar"
      class={cn("flex touch-none select-none", props.class ?? props.className)}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                    Tooltip, HoverCard, AlertDialog, Menus                  */
/* -------------------------------------------------------------------------- */

const HoverStateCtx = createContext<Signal<boolean> | null>(null);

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

export function TooltipTrigger(props: CommonPrimitiveProps): Child {
  return (
    <span data-slot="tooltip-trigger" class={props.class ?? props.className}>
      {props.children}
    </span>
  );
}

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

const MenuOpenCtx = createContext<Signal<boolean> | null>(null);

export function DropdownMenu(props: CommonPrimitiveProps): Child {
  const open = signal(false);
  return (
    <Provider context={MenuOpenCtx} value={open}>
      <div data-slot="dropdown-menu" class="relative inline-block">
        {props.children}
      </div>
    </Provider>
  );
}

export function DropdownMenuTrigger(props: CommonPrimitiveProps): Child {
  const open = useContext(MenuOpenCtx);
  return (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={open?.() ? "true" : "false"}
      data-slot="dropdown-menu-trigger"
      onClick={() => open?.set(!open())}
      class={props.class ?? props.className}
    >
      {props.children}
    </button>
  );
}

export function DropdownMenuPortal(props: { readonly children?: Child }): Child {
  return <>{props.children}</>;
}

export function DropdownMenuContent(props: CommonPrimitiveProps): Child {
  const open = useContext(MenuOpenCtx);
  return (
    <div
      role="menu"
      data-slot="dropdown-menu-content"
      hidden={open?.() ? undefined : true}
      class={cn(
        "z-50 min-w-[8rem] rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </div>
  );
}

export function DropdownMenuItem(
  props: CommonPrimitiveProps & { readonly onClick?: (() => void) | undefined },
): Child {
  const open = useContext(MenuOpenCtx);
  return (
    <button
      type="button"
      role="menuitem"
      data-slot="dropdown-menu-item"
      onClick={() => {
        props.onClick?.();
        open?.set(false);
      }}
      class={cn(
        "flex w-full cursor-pointer items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </button>
  );
}

export const DropdownMenuCheckboxItem = DropdownMenuItem;
export const DropdownMenuRadioItem = DropdownMenuItem;
export const DropdownMenuSubTrigger = DropdownMenuItem;
export const DropdownMenuSubContent = DropdownMenuContent;
export const DropdownMenuSub = DropdownMenu;
export function DropdownMenuGroup(props: CommonPrimitiveProps): Child {
  return (
    // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA menu group
    <div role="group" data-slot="dropdown-menu-group" class={props.class ?? props.className}>
      {props.children}
    </div>
  );
}
export const DropdownMenuRadioGroup = DropdownMenuGroup;
export function DropdownMenuLabel(props: CommonPrimitiveProps): Child {
  return (
    <div
      data-slot="dropdown-menu-label"
      class={cn("px-2 py-1.5 text-sm font-medium", props.class ?? props.className)}
    >
      {props.children}
    </div>
  );
}
export function DropdownMenuSeparator(props: CommonPrimitiveProps): Child {
  return (
    <hr
      data-slot="dropdown-menu-separator"
      class={cn("-mx-1 my-1 h-px border-0 bg-border", props.class ?? props.className)}
    />
  );
}
export function DropdownMenuShortcut(props: CommonPrimitiveProps): Child {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      class={cn("ml-auto text-xs tracking-widest text-muted-foreground", props.class ?? props.className)}
    >
      {props.children}
    </span>
  );
}

export const ContextMenu = DropdownMenu;
export const ContextMenuTrigger = DropdownMenuTrigger;
export const ContextMenuPortal = DropdownMenuPortal;
export const ContextMenuContent = DropdownMenuContent;
export const ContextMenuItem = DropdownMenuItem;
export const ContextMenuCheckboxItem = DropdownMenuCheckboxItem;
export const ContextMenuRadioGroup = DropdownMenuRadioGroup;
export const ContextMenuRadioItem = DropdownMenuRadioItem;
export const ContextMenuLabel = DropdownMenuLabel;
export const ContextMenuSeparator = DropdownMenuSeparator;
export const ContextMenuShortcut = DropdownMenuShortcut;
export const ContextMenuGroup = DropdownMenuGroup;
export const ContextMenuSub = DropdownMenuSub;
export const ContextMenuSubTrigger = DropdownMenuSubTrigger;
export const ContextMenuSubContent = DropdownMenuSubContent;

export const Menubar = DropdownMenuGroup;
export const MenubarMenu = DropdownMenu;
export const MenubarTrigger = DropdownMenuTrigger;
export const MenubarContent = DropdownMenuContent;
export const MenubarItem = DropdownMenuItem;
export const MenubarSeparator = DropdownMenuSeparator;
export const MenubarShortcut = DropdownMenuShortcut;
export const MenubarCheckboxItem = DropdownMenuCheckboxItem;
export const MenubarRadioGroup = DropdownMenuRadioGroup;
export const MenubarRadioItem = DropdownMenuRadioItem;
export const MenubarPortal = DropdownMenuPortal;
export const MenubarSub = DropdownMenuSub;
export const MenubarSubTrigger = DropdownMenuSubTrigger;
export const MenubarSubContent = DropdownMenuSubContent;
export const MenubarGroup = DropdownMenuGroup;
export const MenubarLabel = DropdownMenuLabel;

export function NavigationMenu(props: CommonPrimitiveProps): Child {
  return (
    <nav
      data-slot="navigation-menu"
      class={cn("relative flex items-center justify-center", props.class ?? props.className)}
    >
      {props.children}
    </nav>
  );
}
export function NavigationMenuList(props: CommonPrimitiveProps): Child {
  return (
    <ul
      data-slot="navigation-menu-list"
      class={cn("flex list-none items-center gap-1", props.class ?? props.className)}
    >
      {props.children}
    </ul>
  );
}
export function NavigationMenuItem(props: CommonPrimitiveProps): Child {
  return (
    <li data-slot="navigation-menu-item" class={props.class ?? props.className}>
      {props.children}
    </li>
  );
}
export const NavigationMenuTrigger = DropdownMenuTrigger;
export const NavigationMenuContent = DropdownMenuContent;
export function NavigationMenuLink(
  props: CommonPrimitiveProps & { readonly href?: string | undefined },
): Child {
  return (
    <a href={props.href} data-slot="navigation-menu-link" class={props.class ?? props.className}>
      {props.children}
    </a>
  );
}
export const NavigationMenuViewport = DropdownMenuGroup;
export const NavigationMenuIndicator = DropdownMenuGroup;
