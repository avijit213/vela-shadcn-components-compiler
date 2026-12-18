import { type Child, createContext, Provider, type Signal, signal, useContext } from "vela";
import { cn } from "../cn.ts";
import type { CommonPrimitiveProps } from "./shared.tsx";

/** Accessible separator primitive compatible with `@radix-ui/react-separator`. */
export function Separator(
  props: CommonPrimitiveProps & {
    readonly orientation?: "horizontal" | "vertical" | undefined;
    readonly decorative?: boolean | undefined;
  },
): Child {
  const orientation = props.orientation ?? "horizontal";
  const sizeClass = orientation === "horizontal" ? "h-px w-full" : "h-full w-px";
  if (props.decorative) {
    return (
      <div
        role="none"
        data-slot={props["data-slot"] ?? "separator"}
        data-orientation={orientation}
        class={cn("shrink-0 bg-border", sizeClass, props.class ?? props.className)}
      />
    );
  }
  return (
    <hr
      aria-orientation={orientation}
      data-slot={props["data-slot"] ?? "separator"}
      data-orientation={orientation}
      class={cn("shrink-0 border-0 bg-border", sizeClass, props.class ?? props.className)}
    />
  );
}

/** Accessible progress bar primitive compatible with `@radix-ui/react-progress`. */
export function Progress(
  props: CommonPrimitiveProps & { readonly value?: number | undefined; readonly max?: number | undefined },
): Child {
  const max = props.max ?? 100;
  const pct = Math.max(0, Math.min(100, ((props.value ?? 0) / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={props.value ?? 0}
      data-slot={props["data-slot"] ?? "progress"}
      class={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
        props.class ?? props.className,
      )}
    >
      <div class="h-full bg-primary transition-all" style={`width: ${pct}%`} />
      {props.children}
    </div>
  );
}

/** Aspect-ratio box primitive compatible with `@radix-ui/react-aspect-ratio`. */
export function AspectRatio(props: CommonPrimitiveProps & { readonly ratio?: number | undefined }): Child {
  const ratio = props.ratio ?? 1;
  return (
    <div
      data-slot={props["data-slot"] ?? "aspect-ratio"}
      style={`position: relative; width: 100%; aspect-ratio: ${ratio};`}
      class={props.class ?? props.className}
    >
      {props.children}
    </div>
  );
}

const AvatarLoadedCtx = createContext<Signal<boolean> | null>(null);

/** Avatar container compatible with `@radix-ui/react-avatar`. */
export function Avatar(props: CommonPrimitiveProps): Child {
  const loaded = signal(true);
  return (
    <Provider context={AvatarLoadedCtx} value={loaded}>
      <span
        data-slot={props["data-slot"] ?? "avatar"}
        class={cn(
          "relative flex size-8 shrink-0 overflow-hidden rounded-full",
          props.class ?? props.className,
        )}
      >
        {props.children}
      </span>
    </Provider>
  );
}

/** Image inside {@link Avatar}. */
export function AvatarImage(
  props: CommonPrimitiveProps & { readonly src?: string | undefined; readonly alt?: string | undefined },
): Child {
  const loaded = useContext(AvatarLoadedCtx);
  return (
    <img
      src={props.src}
      alt={props.alt ?? ""}
      data-slot={props["data-slot"] ?? "avatar-image"}
      onLoad={() => loaded?.set(true)}
      onError={() => loaded?.set(false)}
      class={cn("aspect-square size-full object-cover", props.class ?? props.className)}
    />
  );
}

/** Fallback badge inside {@link Avatar}. */
export function AvatarFallback(props: CommonPrimitiveProps): Child {
  return (
    <span
      data-slot={props["data-slot"] ?? "avatar-fallback"}
      class={cn(
        "flex size-full items-center justify-center rounded-full bg-muted",
        props.class ?? props.className,
      )}
    >
      {props.children}
    </span>
  );
}

/** Scrollable viewport compatible with `@radix-ui/react-scroll-area`. */
export function ScrollArea(props: CommonPrimitiveProps): Child {
  return (
    <div data-slot="scroll-area" class={cn("relative overflow-auto", props.class ?? props.className)}>
      {props.children}
    </div>
  );
}

/** Scrollbar track inside {@link ScrollArea}. */
export function ScrollBar(props: CommonPrimitiveProps): Child {
  return (
    <div
      data-slot="scroll-area-scrollbar"
      class={cn("flex touch-none select-none", props.class ?? props.className)}
    />
  );
}
