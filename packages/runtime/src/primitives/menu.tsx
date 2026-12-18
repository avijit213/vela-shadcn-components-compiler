import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { cn } from "../cn.ts";
import { type CommonPrimitiveProps, createSlotComponent, useDismissableLayer } from "./shared.tsx";

/**
 * Factory creating a complete accessible menu family (`Root`, `Trigger`, `Portal`, `Content`,
 * `Item`, `Group`, `Label`, `Separator`, `Shortcut`) with outside-click dismissal, Escape
 * closing, and ArrowDown/ArrowUp roving focus.
 */
export function createMenuFamily(slotPrefix: string) {
  const OpenCtx = createContext<Signal<boolean> | null>(null);

  function Root(props: CommonPrimitiveProps): Child {
    const open = signal(false);
    let rootRef: HTMLElement | undefined;
    useDismissableLayer(
      () => open(),
      () => open.set(false),
      () => rootRef,
    );
    return (
      <Provider context={OpenCtx} value={open}>
        <div
          ref={(el: HTMLElement) => {
            rootRef = el;
          }}
          data-slot={slotPrefix}
          data-state={open() ? "open" : "closed"}
          class="relative inline-block"
        >
          {props.children}
        </div>
      </Provider>
    );
  }

  function Trigger(props: CommonPrimitiveProps): Child {
    const open = useContext(OpenCtx);
    return (
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open?.() ? "true" : "false"}
        data-slot={`${slotPrefix}-trigger`}
        onClick={() => open?.set(!open())}
        class={props.class ?? props.className}
      >
        {props.children}
      </button>
    );
  }

  function Portal(props: { readonly children?: Child }): Child {
    return <>{props.children}</>;
  }

  function Content(props: CommonPrimitiveProps): Child {
    const open = useContext(OpenCtx);
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const target = e.currentTarget;
      if (!(target instanceof HTMLElement)) return;
      const items = [...target.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])')];
      if (items.length === 0) return;
      e.preventDefault();
      const activeIdx =
        document.activeElement instanceof HTMLElement ? items.indexOf(document.activeElement) : -1;
      const delta = e.key === "ArrowDown" ? 1 : -1;
      const nextIdx = (activeIdx + delta + items.length) % items.length;
      items[nextIdx]?.focus();
    };

    return (
      <div
        role="menu"
        data-slot={`${slotPrefix}-content`}
        data-state={open?.() ? "open" : "closed"}
        hidden={open?.() ? undefined : true}
        onKeyDown={onKeyDown}
        class={cn(
          "z-50 min-w-[8rem] rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
          props.class ?? props.className,
        )}
      >
        {props.children}
      </div>
    );
  }

  function Item(props: CommonPrimitiveProps & { readonly onClick?: (() => void) | undefined }): Child {
    const open = useContext(OpenCtx);
    return (
      <button
        type="button"
        role="menuitem"
        data-slot={`${slotPrefix}-item`}
        onClick={() => {
          props.onClick?.();
          open?.set(false);
        }}
        class={cn(
          "flex w-full cursor-pointer items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent focus:bg-accent",
          props.class ?? props.className,
        )}
      >
        {props.children}
      </button>
    );
  }

  function Group(props: CommonPrimitiveProps): Child {
    return (
      // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA menu group
      <div role="group" data-slot={`${slotPrefix}-group`} class={props.class ?? props.className}>
        {props.children}
      </div>
    );
  }

  const Label = createSlotComponent("div", `${slotPrefix}-label`, "px-2 py-1.5 text-sm font-medium");
  const Separator = createSlotComponent(
    "hr",
    `${slotPrefix}-separator`,
    "-mx-1 my-1 h-px border-0 bg-border",
  );
  const Shortcut = createSlotComponent(
    "span",
    `${slotPrefix}-shortcut`,
    "ml-auto text-xs tracking-widest text-muted-foreground",
  );

  return { Root, Trigger, Portal, Content, Item, Group, Label, Separator, Shortcut };
}

const dropdownFamily = createMenuFamily("dropdown-menu");
export const DropdownMenu = dropdownFamily.Root;
export const DropdownMenuTrigger = dropdownFamily.Trigger;
export const DropdownMenuPortal = dropdownFamily.Portal;
export const DropdownMenuContent = dropdownFamily.Content;
export const DropdownMenuItem = dropdownFamily.Item;
export const DropdownMenuCheckboxItem = dropdownFamily.Item;
export const DropdownMenuRadioItem = dropdownFamily.Item;
export const DropdownMenuSubTrigger = dropdownFamily.Item;
export const DropdownMenuSubContent = dropdownFamily.Content;
export const DropdownMenuSub = dropdownFamily.Root;
export const DropdownMenuGroup = dropdownFamily.Group;
export const DropdownMenuRadioGroup = dropdownFamily.Group;
export const DropdownMenuLabel = dropdownFamily.Label;
export const DropdownMenuSeparator = dropdownFamily.Separator;
export const DropdownMenuShortcut = dropdownFamily.Shortcut;

const contextFamily = createMenuFamily("context-menu");
export const ContextMenu = contextFamily.Root;
export const ContextMenuTrigger = contextFamily.Trigger;
export const ContextMenuPortal = contextFamily.Portal;
export const ContextMenuContent = contextFamily.Content;
export const ContextMenuItem = contextFamily.Item;
export const ContextMenuCheckboxItem = contextFamily.Item;
export const ContextMenuRadioItem = contextFamily.Item;
export const ContextMenuSubTrigger = contextFamily.Item;
export const ContextMenuSubContent = contextFamily.Content;
export const ContextMenuSub = contextFamily.Root;
export const ContextMenuGroup = contextFamily.Group;
export const ContextMenuRadioGroup = contextFamily.Group;
export const ContextMenuLabel = contextFamily.Label;
export const ContextMenuSeparator = contextFamily.Separator;
export const ContextMenuShortcut = contextFamily.Shortcut;

const menubarFamily = createMenuFamily("menubar");
export const Menubar = menubarFamily.Group;
export const MenubarMenu = menubarFamily.Root;
export const MenubarTrigger = menubarFamily.Trigger;
export const MenubarPortal = menubarFamily.Portal;
export const MenubarContent = menubarFamily.Content;
export const MenubarItem = menubarFamily.Item;
export const MenubarCheckboxItem = menubarFamily.Item;
export const MenubarRadioItem = menubarFamily.Item;
export const MenubarSubTrigger = menubarFamily.Item;
export const MenubarSubContent = menubarFamily.Content;
export const MenubarSub = menubarFamily.Root;
export const MenubarGroup = menubarFamily.Group;
export const MenubarRadioGroup = menubarFamily.Group;
export const MenubarLabel = menubarFamily.Label;
export const MenubarSeparator = menubarFamily.Separator;
export const MenubarShortcut = menubarFamily.Shortcut;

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
