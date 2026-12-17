import { type Child, signal } from "vela";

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
