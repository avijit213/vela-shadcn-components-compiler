import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { useStableId } from "vela/ui";
import { cn } from "../cn.ts";
import { type CommonPrimitiveProps, createSlotComponent, useControlledValue } from "./shared.tsx";

/* -------------------------------------------------------------------------- */
/*                          Form (react-hook-form bridge)                     */
/* -------------------------------------------------------------------------- */

export interface FormValidator<TValues extends Record<string, unknown>> {
  validate(values: TValues): Partial<Record<keyof TValues, string>>;
}

export interface UseFormResult<TValues extends Record<string, unknown>> {
  readonly values: Signal<TValues>;
  readonly errors: Signal<Partial<Record<keyof TValues, string>>>;
  setValue<K extends keyof TValues>(field: K, value: TValues[K]): void;
  watch<K extends keyof TValues>(field: K): TValues[K];
  register(field: keyof TValues): {
    readonly name: string;
    readonly value: string;
    readonly onInput: (e: Event) => void;
  };
  handleSubmit(onValid: (values: TValues) => unknown): (e: Event) => Promise<void>;
}

/** Signal-backed form controller compatible with shadcn `<Form>` + `react-hook-form` usage. */
export function useForm<TValues extends Record<string, unknown>>(options: {
  readonly defaultValues: TValues;
  readonly validator?: FormValidator<TValues> | undefined;
}): UseFormResult<TValues> {
  const values = signal<TValues>({ ...options.defaultValues });
  const errors = signal<Partial<Record<keyof TValues, string>>>({});

  const setValue = <K extends keyof TValues>(field: K, value: TValues[K]): void => {
    values.set({ ...values(), [field]: value });
  };

  return {
    values,
    errors,
    setValue,
    watch: <K extends keyof TValues>(field: K): TValues[K] => values()[field],
    register: (field) => ({
      name: String(field),
      value: String(values()[field] ?? ""),
      onInput: (e: Event) => {
        if (e.currentTarget instanceof HTMLInputElement || e.currentTarget instanceof HTMLTextAreaElement) {
          setValue(field, e.currentTarget.value as TValues[typeof field]);
        }
      },
    }),
    handleSubmit: (onValid) => async (e: Event) => {
      e.preventDefault();
      const current = values();
      const errs = options.validator ? options.validator.validate(current) : {};
      errors.set(errs);
      if (Object.keys(errs).length === 0) {
        await onValid(current);
      }
    },
  };
}

const FormFieldIdCtx = createContext<string>("");
const FormErrorCtx = createContext<Signal<string | undefined> | null>(null);

export const Form = createSlotComponent("div", "form", "");

/** Field wrapper providing a shared `useStableId` and error signal for label/control/message. */
export function FormField(props: CommonPrimitiveProps & { readonly error?: string | undefined }): Child {
  const errSig = signal<string | undefined>(props.error);
  return (
    <Provider context={FormErrorCtx} value={errSig}>
      <div data-slot="form-field" class={cn("grid gap-2", props.class ?? props.className)}>
        {props.children}
      </div>
    </Provider>
  );
}

export function FormItem(props: CommonPrimitiveProps): Child {
  const id = useStableId();
  return (
    <Provider context={FormFieldIdCtx} value={id}>
      <div data-slot="form-item" class={cn("grid gap-2", props.class ?? props.className)}>
        {props.children}
      </div>
    </Provider>
  );
}

export function FormLabel(props: CommonPrimitiveProps): Child {
  const id = useContext(FormFieldIdCtx);
  const err = useContext(FormErrorCtx);
  return (
    <label
      for={id}
      data-slot="form-label"
      data-error={err?.() ? "true" : undefined}
      class={cn("text-sm font-medium data-[error=true]:text-destructive", props.class ?? props.className)}
    >
      {props.children}
    </label>
  );
}

export function FormControl(props: CommonPrimitiveProps): Child {
  const id = useContext(FormFieldIdCtx);
  return (
    <div id={id} data-slot="form-control" class={props.class ?? props.className}>
      {props.children}
    </div>
  );
}

export const FormDescription = createSlotComponent(
  "div",
  "form-description",
  "text-sm text-muted-foreground",
);

export function FormMessage(props: CommonPrimitiveProps): Child {
  const err = useContext(FormErrorCtx);
  const msg = () => props.children ?? err?.();
  return (
    <p
      data-slot="form-message"
      class={cn("text-sm font-medium text-destructive", props.class ?? props.className)}
    >
      {msg()}
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/*                       Calendar (react-day-picker bridge)                   */
/* -------------------------------------------------------------------------- */

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

/** Zero-React accessible month calendar compatible with `react-day-picker` / shadcn `<Calendar />`. */
export function Calendar(
  props: CommonPrimitiveProps & {
    readonly selected?: Date | undefined;
    readonly onSelect?: ((date: Date) => void) | undefined;
    readonly initialMonth?: Date | undefined;
  },
): Child {
  const anchor = props.selected ?? props.initialMonth ?? new Date(2026, 0, 1);
  const viewMonth = signal(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const selectedState = useControlledValue(
    () => props.selected,
    props.selected,
    (d) => {
      if (d) props.onSelect?.(d);
    },
  );

  const shiftMonth = (delta: number): void => {
    const cur = viewMonth();
    viewMonth.set(new Date(cur.getFullYear(), cur.getMonth() + delta, 1));
  };

  const monthDays = () => {
    const cur = viewMonth();
    const firstDay = new Date(cur.getFullYear(), cur.getMonth(), 1).getDay();
    const total = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= total; d += 1) cells.push(d);
    return cells;
  };

  const isSameDay = (day: number): boolean => {
    const sel = selectedState.get();
    const cur = viewMonth();
    return (
      sel !== undefined &&
      sel.getFullYear() === cur.getFullYear() &&
      sel.getMonth() === cur.getMonth() &&
      sel.getDate() === day
    );
  };

  const monthLabel = () => viewMonth().toLocaleString("en-US", { month: "long", year: "numeric" });

  return (
    <div
      data-slot="calendar"
      class={cn("w-fit rounded-md border bg-background p-3", props.class ?? props.className)}
    >
      <div class="mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Previous month"
          data-slot="calendar-prev"
          onClick={() => shiftMonth(-1)}
          class="rounded border px-2 py-1 text-xs hover:bg-accent"
        >
          Prev
        </button>
        <div data-slot="calendar-caption" class="text-sm font-medium">
          {monthLabel()}
        </div>
        <button
          type="button"
          aria-label="Next month"
          data-slot="calendar-next"
          onClick={() => shiftMonth(1)}
          class="rounded border px-2 py-1 text-xs hover:bg-accent"
        >
          Next
        </button>
      </div>
      <div class="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {WEEKDAYS.map((w) => (
          <div class="py-1 font-medium">{w}</div>
        ))}
        {monthDays().map((day) =>
          day === null ? (
            <div />
          ) : (
            <button
              type="button"
              aria-pressed={isSameDay(day) ? "true" : "false"}
              data-slot="calendar-day"
              data-selected={isSameDay(day) ? "true" : "false"}
              onClick={() => {
                const cur = viewMonth();
                selectedState.set(new Date(cur.getFullYear(), cur.getMonth(), day));
              }}
              class={cn(
                "size-8 rounded-md text-xs transition hover:bg-accent",
                isSameDay(day) ? "bg-primary text-primary-foreground" : "",
              )}
            >
              {day}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                     DataTable (@tanstack/react-table bridge)               */
/* -------------------------------------------------------------------------- */

export interface DataTableColumn<T> {
  readonly key: keyof T & string;
  readonly header: string;
}

/** Reactive sorting, filtering, and pagination state helper for shadcn DataTable. */
export function createDataTable<T extends Record<string, unknown>>(options: {
  readonly data: readonly T[];
  readonly columns: readonly DataTableColumn<T>[];
  readonly pageSize?: number | undefined;
}) {
  const filter = signal("");
  const sortKey = signal<(keyof T & string) | null>(null);
  const sortAsc = signal(true);
  const page = signal(0);
  const pageSize = Math.max(1, options.pageSize ?? 10);

  const filtered = () => {
    const q = filter().trim().toLowerCase();
    const list = q
      ? options.data.filter((row) =>
          options.columns.some((col) =>
            String(row[col.key] ?? "")
              .toLowerCase()
              .includes(q),
          ),
        )
      : [...options.data];
    const key = sortKey();
    if (key) {
      list.sort((a, b) => {
        const cmp = String(a[key] ?? "").localeCompare(String(b[key] ?? ""));
        return sortAsc() ? cmp : -cmp;
      });
    }
    return list;
  };

  const pageRows = () => {
    const start = page() * pageSize;
    return filtered().slice(start, start + pageSize);
  };

  const toggleSort = (key: keyof T & string): void => {
    if (sortKey() === key) sortAsc.set(!sortAsc());
    else {
      sortKey.set(key);
      sortAsc.set(true);
    }
  };

  return { filter, sortKey, sortAsc, page, pageRows, filtered, toggleSort };
}

/* -------------------------------------------------------------------------- */
/*                      Carousel (embla-carousel-react bridge)                */
/* -------------------------------------------------------------------------- */

const CarouselCtx = createContext<{
  index: Signal<number>;
  count: Signal<number>;
  prev: () => void;
  next: () => void;
} | null>(null);

/** Scroll-snap carousel root compatible with `embla-carousel-react` / shadcn `<Carousel />`. */
export function Carousel(props: CommonPrimitiveProps & { readonly itemCount?: number | undefined }): Child {
  const index = signal(0);
  const count = signal(props.itemCount ?? 1);
  const prev = () => index.set(Math.max(0, index() - 1));
  const next = () => index.set(Math.min(Math.max(0, count() - 1), index() + 1));

  return (
    <Provider context={CarouselCtx} value={{ index, count, prev, next }}>
      <section
        aria-roledescription="carousel"
        aria-label={props["aria-label"] ?? "Carousel"}
        data-slot="carousel"
        class={cn("relative", props.class ?? props.className)}
      >
        {props.children}
      </section>
    </Provider>
  );
}

export function CarouselContent(props: CommonPrimitiveProps): Child {
  const ctx = useContext(CarouselCtx);
  return (
    <div class="overflow-hidden">
      <div
        data-slot="carousel-content"
        style={`transform: translateX(-${(ctx?.index() ?? 0) * 100}%); transition: transform 250ms ease;`}
        class={cn("flex", props.class ?? props.className)}
      >
        {props.children}
      </div>
    </div>
  );
}

export const CarouselItem = createSlotComponent(
  "div",
  "carousel-item",
  "min-w-0 shrink-0 grow-0 basis-full",
);

export function CarouselPrevious(props: CommonPrimitiveProps): Child {
  const ctx = useContext(CarouselCtx);
  return (
    <button
      type="button"
      aria-label="Previous slide"
      data-slot="carousel-previous"
      onClick={() => ctx?.prev()}
      class={cn(
        "rounded-full border bg-background px-2.5 py-1 text-xs shadow-xs",
        props.class ?? props.className,
      )}
    >
      {props.children ?? "Prev"}
    </button>
  );
}

export function CarouselNext(props: CommonPrimitiveProps): Child {
  const ctx = useContext(CarouselCtx);
  return (
    <button
      type="button"
      aria-label="Next slide"
      data-slot="carousel-next"
      onClick={() => ctx?.next()}
      class={cn(
        "rounded-full border bg-background px-2.5 py-1 text-xs shadow-xs",
        props.class ?? props.className,
      )}
    >
      {props.children ?? "Next"}
    </button>
  );
}
