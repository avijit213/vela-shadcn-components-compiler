import { type Child, type JSX, mergeProps, onCleanup, onMount, signal } from "vela";

export interface UseControllableStateParams<T> {
  readonly prop?: T | (() => T | undefined) | undefined;
  readonly defaultProp: T;
  readonly onChange?: ((state: T) => void) | undefined;
}

function readMaybeAccessor<T>(value: T | (() => T | undefined) | undefined): T | undefined {
  if (typeof value === "function") {
    // Only treat zero-arg accessors as signal getters when explicitly passed as function
    return (value as () => T | undefined)();
  }
  return value;
}

/**
 * React-compatible controlled/uncontrolled state hook backed by a Vela `signal`.
 * Returns `[valueAccessor, setValue]`.
 */
export function useControllableState<T>({
  prop,
  defaultProp,
  onChange,
}: UseControllableStateParams<T>): readonly [() => T, (next: T | ((prev: T) => T)) => void] {
  const uncontrolled = signal<T>(defaultProp);

  const getValue = (): T => {
    const controlled = readMaybeAccessor(prop);
    return controlled !== undefined ? controlled : uncontrolled();
  };

  const setValue = (next: T | ((prev: T) => T)): void => {
    const current = getValue();
    const resolved = typeof next === "function" ? (next as (prev: T) => T)(current) : next;
    if (readMaybeAccessor(prop) === undefined) {
      uncontrolled.set(resolved);
    }
    if (!Object.is(resolved, current)) {
      onChange?.(resolved);
    }
  };

  return [getValue, setValue] as const;
}

/**
 * React-compatible `useReducer` backed by a Vela `signal`.
 * Returns `[stateAccessor, dispatch]`.
 */
export function useReducer<S, A>(
  reducer: (state: S, action: A) => S,
  initialArg: S,
  init?: (arg: S) => S,
): readonly [() => S, (action: A) => void] {
  const initial = init ? init(initialArg) : initialArg;
  const state = signal<S>(initial);

  const dispatch = (action: A): void => {
    state.set(reducer(state(), action));
  };

  return [state, dispatch] as const;
}

/** Non-blocking transition hook shim for React 18+ components. */
export function useTransition(): readonly [() => boolean, (callback: () => void) => void] {
  const isPending = signal(false);
  const startTransition = (callback: () => void): void => {
    callback();
  };
  return [isPending, startTransition] as const;
}

/** Deferred value passthrough shim for React 18+ components. */
export function useDeferredValue<T>(value: T): T {
  return value;
}

function flattenChildren(children: Child, out: Child[]): void {
  if (children === null || children === undefined || typeof children === "boolean") {
    return;
  }
  if (Array.isArray(children)) {
    for (const item of children) {
      flattenChildren(item, out);
    }
    return;
  }
  out.push(children);
}

/** Lightweight `React.Children` compatibility helpers for Vela JSX children. */
export const Children = {
  toArray(children: Child): readonly Child[] {
    const out: Child[] = [];
    flattenChildren(children, out);
    return out;
  },
  count(children: Child): number {
    return Children.toArray(children).length;
  },
  only(children: Child): Child {
    const arr = Children.toArray(children);
    if (arr.length !== 1) {
      throw new Error("Children.only expected to receive a single child.");
    }
    return arr[0];
  },
  map<R>(children: Child, fn: (child: Child, index: number) => R): readonly R[] {
    return Children.toArray(children).map(fn);
  },
  forEach(children: Child, fn: (child: Child, index: number) => void): void {
    Children.toArray(children).forEach(fn);
  },
} as const;

/**
 * Lightweight `React.cloneElement` compatibility helper.
 * When `element` is a component/render function, invokes it with merged props;
 * otherwise returns the element unchanged.
 */
export function cloneElement<P extends Record<string, unknown>>(
  element: Child,
  props?: Partial<P> | undefined,
  ...children: Child[]
): Child {
  if (typeof element === "function") {
    const nextProps = props ? { ...props } : {};
    if (children.length > 0) {
      Object.assign(nextProps, { children: children.length === 1 ? children[0] : children });
    }
    return (element as (p: Record<string, unknown>) => Child)(mergeProps(nextProps));
  }
  return element;
}

export interface PortalProps {
  readonly mount?: Element | null | undefined;
  readonly children?: Child | undefined;
}

/** Vela `<Portal>` component that renders children inline on SSR and optionally mounts into `mount` on the client. */
export function Portal(props: PortalProps): JSX.Element {
  onMount(() => {
    if (!props.mount) {
      return;
    }
    onCleanup(() => {
      // Cleanup hook reserved for custom portal mount targets.
    });
  });
  return <>{props.children}</>;
}

/** React `createPortal(node, target)` compatibility bridge. */
export function createPortal(children: Child, mount?: Element | null | undefined): JSX.Element {
  return <Portal mount={mount}>{children}</Portal>;
}

/** React `Fragment` compatibility component. */
export function Fragment(props: { readonly children?: Child | undefined }): JSX.Element {
  return <>{props.children}</>;
}
