import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { cn } from "../cn.ts";
import type { CommonPrimitiveProps } from "./shared.ts";

const MenuOpenCtx = createContext<Signal<boolean> | null>(null);

/** Dropdown menu root compatible with `@radix-ui/react-dropdown-menu`. */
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

/** Trigger button opening {@link DropdownMenu}. */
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

/** Portal passthrough for {@link DropdownMenu}. */
export function DropdownMenuPortal(props: { readonly children?: Child }): Child {
  return <>{props.children}</>;
}

/** Floating menu container inside {@link DropdownMenu}. */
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

/** Actionable item inside {@link DropdownMenuContent}. */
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

/** Menu item group container. */
export function DropdownMenuGroup(props: CommonPrimitiveProps): Child {
  return (
    // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA menu group
    <div role="group" data-slot="dropdown-menu-group" class={props.class ?? props.className}>
      {props.children}
    </div>
  );
}

export const DropdownMenuRadioGroup = DropdownMenuGroup;

/** Section label inside {@link DropdownMenuContent}. */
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

/** Horizontal separator inside {@link DropdownMenuContent}. */
export function DropdownMenuSeparator(props: CommonPrimitiveProps): Child {
  return (
    <hr
      data-slot="dropdown-menu-separator"
      class={cn("-mx-1 my-1 h-px border-0 bg-border", props.class ?? props.className)}
    />
  );
}

/** Keyboard shortcut hint inside {@link DropdownMenuItem}. */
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

/** Navigation menu container compatible with `@radix-ui/react-navigation-menu`. */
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

/** Navigation item list inside {@link NavigationMenu}. */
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

/** Navigation list item inside {@link NavigationMenuList}. */
export function NavigationMenuItem(props: CommonPrimitiveProps): Child {
  return (
    <li data-slot="navigation-menu-item" class={props.class ?? props.className}>
      {props.children}
    </li>
  );
}

export const NavigationMenuTrigger = DropdownMenuTrigger;
export const NavigationMenuContent = DropdownMenuContent;

/** Navigation link inside {@link NavigationMenuItem}. */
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
