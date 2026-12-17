import { type Child, type JSX, mergeProps } from "vela";

/**
 * React-compatible `ComponentProps<T>` helper mapped onto Vela's intrinsic DOM element attributes.
 */
export type ComponentProps<T extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[T] & {
  className?: string;
  children?: Child;
};

/**
 * Props accepted by {@link Slot}.
 */
export interface SlotProps {
  readonly children?: Child;
  readonly [key: string]: unknown;
}

/**
 * Polymorphic `asChild` / `Slot` wrapper built on Vela's `mergeProps`.
 * When `children` is a render function `(slotProps) => Child`, passes merged props directly;
 * otherwise wraps children in a `display:contents` element carrying the forwarded attributes.
 *
 * @param props - Forwarded attributes, event handlers, and children.
 * @returns Merged child element or `display:contents` slot wrapper.
 */
export function Slot(props: SlotProps): Child {
  const forwarded = mergeProps(props, {});
  if (typeof props.children === "function") {
    const renderFn = props.children;
    if (typeof renderFn === "function") {
      return (renderFn as (p: Readonly<Record<string, unknown>>) => Child)(forwarded);
    }
  }
  return (
    <span data-slot="slot" style="display:contents" {...forwarded}>
      {props.children}
    </span>
  );
}

/**
 * Intrinsic HTML tag component wrappers so polymorphic `asChild ? Slot : "button"` patterns
 * always pass a real Vela component function to `<Comp />` in both SSR and client builds.
 */
export const Primitive = {
  a: (props: JSX.IntrinsicElements["a"]): Child => <a {...props} />,
  button: (props: JSX.IntrinsicElements["button"]): Child => <button {...props} />,
  div: (props: JSX.IntrinsicElements["div"]): Child => <div {...props} />,
  // biome-ignore lint/a11y/noLabelWithoutControl: polymorphic wrapper forwards caller attributes
  label: (props: JSX.IntrinsicElements["label"]): Child => <label {...props} />,
  li: (props: JSX.IntrinsicElements["li"]): Child => <li {...props} />,
  nav: (props: JSX.IntrinsicElements["nav"]): Child => <nav {...props} />,
  p: (props: JSX.IntrinsicElements["p"]): Child => <p {...props} />,
  section: (props: JSX.IntrinsicElements["section"]): Child => <section {...props} />,
  span: (props: JSX.IntrinsicElements["span"]): Child => <span {...props} />,
};
