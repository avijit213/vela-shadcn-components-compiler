import { type Child, onCleanup, onMount, signal } from "vela";
import { cn } from "../cn.ts";

/** Shared props accepted by compiled shadcn/Radix primitive wrappers. */
export interface CommonPrimitiveProps {
  readonly class?: string | undefined;
  readonly className?: string | undefined;
  readonly children?: Child;
  readonly id?: string | undefined;
  readonly "aria-label"?: string | undefined;
  readonly "data-slot"?: string | undefined;
}

/**
 * Controlled/uncontrolled state bridge backed by a Vela `signal`.
 * Returns a reactive `get()` accessor and a `set(next)` mutator that notifies `onChange`.
 */
export function useControlledValue<T>(
  getControlled: () => T | undefined,
  defaultValue: T,
  onChange?: (next: T) => void,
): { readonly get: () => T; readonly set: (next: T) => void } {
  const internal = signal(getControlled() ?? defaultValue);
  return {
    get: () => {
      const controlled = getControlled();
      return controlled !== undefined ? controlled : internal();
    },
    set: (next: T) => {
      internal.set(next);
      onChange?.(next);
    },
  };
}

/**
 * Factory creating lightweight slot-annotated container primitives (`<div>`, `<span>`, `<hr>`)
 * with Tailwind `cn()` class merging.
 */
export function createSlotComponent(
  tag: "div" | "span" | "hr",
  slot: string,
  defaultClass = "",
): (props: CommonPrimitiveProps) => Child {
  if (tag === "hr") {
    return (props: CommonPrimitiveProps): Child => (
      <hr data-slot={props["data-slot"] ?? slot} class={cn(defaultClass, props.class ?? props.className)} />
    );
  }
  if (tag === "span") {
    return (props: CommonPrimitiveProps): Child => (
      <span data-slot={props["data-slot"] ?? slot} class={cn(defaultClass, props.class ?? props.className)}>
        {props.children}
      </span>
    );
  }
  return (props: CommonPrimitiveProps): Child => (
    <div data-slot={props["data-slot"] ?? slot} class={cn(defaultClass, props.class ?? props.className)}>
      {props.children}
    </div>
  );
}

/**
 * Registers global `Escape` key and outside `pointerdown` dismissal handlers
 * while a floating layer is mounted.
 */
export function useDismissableLayer(
  isOpen: () => boolean,
  onClose: () => void,
  getContainer: () => HTMLElement | undefined,
): void {
  onMount(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && isOpen()) onClose();
    };
    const onPointerDown = (e: PointerEvent): void => {
      if (!isOpen()) return;
      const container = getContainer();
      const target = e.target;
      if (container && target instanceof Node && !container.contains(target)) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    onCleanup(() => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    });
  });
}
