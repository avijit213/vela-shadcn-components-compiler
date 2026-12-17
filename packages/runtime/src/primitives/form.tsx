import { type Child, createContext, Provider, signal, useContext } from "vela";
import { cn } from "../cn.ts";
import type { CommonPrimitiveProps } from "./shared.ts";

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

/** Accessible toggle switch compatible with `@radix-ui/react-switch`. */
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

/** Accessible checkbox primitive compatible with `@radix-ui/react-checkbox`. */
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

/** Radio group container compatible with `@radix-ui/react-radio-group`. */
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

/** Individual radio option inside {@link RadioGroup}. */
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

/** Range slider primitive compatible with `@radix-ui/react-slider`. */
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

/** Two-state toggle button compatible with `@radix-ui/react-toggle`. */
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

/** Toggle button group compatible with `@radix-ui/react-toggle-group`. */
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

/** Item inside {@link ToggleGroup}. */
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
