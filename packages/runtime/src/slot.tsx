import { type Child, type JSX, mergeProps } from "vela";

/**
 * React-compatible `ComponentProps<T>` helper mapped onto Vela's intrinsic DOM element attributes.
 */
export type ComponentProps<T extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[T] & {
  className?: string;
  children?: Child;
};

/**
 * Fallback props type when `ComponentProps<typeof Primitive>` targets a custom component.
 */
export type AnyComponentProps = {
  class?: string | undefined;
  className?: string | undefined;
  children?: Child;
  [key: string]: unknown;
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
  article: (props: JSX.IntrinsicElements["article"]): Child => <article {...props} />,
  aside: (props: JSX.IntrinsicElements["aside"]): Child => <aside {...props} />,
  button: (props: JSX.IntrinsicElements["button"]): Child => <button {...props} />,
  div: (props: JSX.IntrinsicElements["div"]): Child => <div {...props} />,
  footer: (props: JSX.IntrinsicElements["footer"]): Child => <footer {...props} />,
  form: (props: JSX.IntrinsicElements["form"]): Child => <form {...props} />,
  h1: (props: JSX.IntrinsicElements["h1"]): Child => <h1 {...props} />,
  h2: (props: JSX.IntrinsicElements["h2"]): Child => <h2 {...props} />,
  h3: (props: JSX.IntrinsicElements["h3"]): Child => <h3 {...props} />,
  h4: (props: JSX.IntrinsicElements["h4"]): Child => <h4 {...props} />,
  h5: (props: JSX.IntrinsicElements["h5"]): Child => <h5 {...props} />,
  h6: (props: JSX.IntrinsicElements["h6"]): Child => <h6 {...props} />,
  header: (props: JSX.IntrinsicElements["header"]): Child => <header {...props} />,
  // biome-ignore lint/a11y/useAltText: polymorphic wrapper forwards caller alt attribute
  img: (props: JSX.IntrinsicElements["img"]): Child => <img {...props} />,
  input: (props: JSX.IntrinsicElements["input"]): Child => <input {...props} />,
  // biome-ignore lint/a11y/noLabelWithoutControl: polymorphic wrapper forwards caller attributes
  label: (props: JSX.IntrinsicElements["label"]): Child => <label {...props} />,
  li: (props: JSX.IntrinsicElements["li"]): Child => <li {...props} />,
  main: (props: JSX.IntrinsicElements["main"]): Child => <main {...props} />,
  nav: (props: JSX.IntrinsicElements["nav"]): Child => <nav {...props} />,
  ol: (props: JSX.IntrinsicElements["ol"]): Child => <ol {...props} />,
  p: (props: JSX.IntrinsicElements["p"]): Child => <p {...props} />,
  section: (props: JSX.IntrinsicElements["section"]): Child => <section {...props} />,
  select: (props: JSX.IntrinsicElements["select"]): Child => <select {...props} />,
  span: (props: JSX.IntrinsicElements["span"]): Child => <span {...props} />,
  table: (props: JSX.IntrinsicElements["table"]): Child => <table {...props} />,
  tbody: (props: JSX.IntrinsicElements["tbody"]): Child => <tbody {...props} />,
  td: (props: JSX.IntrinsicElements["td"]): Child => <td {...props} />,
  textarea: (props: JSX.IntrinsicElements["textarea"]): Child => <textarea {...props} />,
  th: (props: JSX.IntrinsicElements["th"]): Child => <th {...props} />,
  thead: (props: JSX.IntrinsicElements["thead"]): Child => <thead {...props} />,
  tr: (props: JSX.IntrinsicElements["tr"]): Child => <tr {...props} />,
  ul: (props: JSX.IntrinsicElements["ul"]): Child => <ul {...props} />,
};
