import type { Child, JSX } from "vela";
import { cn } from "../cn.ts";
import { DialogContent, DialogOverlay } from "./dialog.tsx";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Tabs,
  TabsContent,
  TabsTrigger,
} from "./disclosure.tsx";
import { RadioGroupItem } from "./form.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./menu.tsx";
import { PopoverContent, PopoverTrigger } from "./overlay.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select.tsx";
import type { CommonPrimitiveProps } from "./shared.tsx";

/* -------------------------------------------------------------------------- */
/*                     Headless UI & React Aria Aliases                       */
/* -------------------------------------------------------------------------- */

/** Accessible `<button>` primitive compatible with Headless UI / React Aria `Button`. */
export function Button(
  props: JSX.IntrinsicElements["button"] & { readonly className?: string | undefined },
): Child {
  return (
    <button type="button" data-slot="button" {...props} class={cn(props.class, props.className)}>
      {props.children}
    </button>
  );
}

/** Heading primitive compatible with React Aria `Heading`. */
export function Heading(
  props: CommonPrimitiveProps & { readonly level?: 1 | 2 | 3 | 4 | undefined },
): Child {
  const cls = cn("font-semibold tracking-tight", props.class ?? props.className);
  if (props.level === 1) return <h1 class={cls}>{props.children}</h1>;
  if (props.level === 3) return <h3 class={cls}>{props.children}</h3>;
  if (props.level === 4) return <h4 class={cls}>{props.children}</h4>;
  return <h2 class={cls}>{props.children}</h2>;
}

export const DialogPanel = DialogContent;
export const Modal = DialogOverlay;

export const Disclosure = Collapsible;
export const DisclosureButton = CollapsibleTrigger;
export const DisclosurePanel = CollapsibleContent;

export const TabGroup = Tabs;
export const Tab = TabsTrigger;
export const TabPanel = TabsContent;

/** Tab panel list wrapper compatible with Headless UI `TabPanels`. */
export function TabPanels(props: CommonPrimitiveProps): Child {
  return (
    <div data-slot="tab-panels" class={props.class ?? props.className}>
      {props.children}
    </div>
  );
}

export const Listbox = Select;
export const ListboxButton = SelectTrigger;
export const ListboxOptions = SelectContent;
export const ListboxOption = SelectItem;
export const ListBox = SelectContent;
export const ListBoxItem = SelectItem;

export const Menu = DropdownMenu;
export const MenuButton = DropdownMenuTrigger;
export const MenuItems = DropdownMenuContent;
export const MenuItem = DropdownMenuItem;

export const PopoverButton = PopoverTrigger;
export const PopoverPanel = PopoverContent;

export const Radio = RadioGroupItem;
