import type { Child } from "vela";

/** Shared props accepted by compiled shadcn/Radix primitive wrappers. */
export interface CommonPrimitiveProps {
  readonly class?: string | undefined;
  readonly className?: string | undefined;
  readonly children?: Child;
  readonly id?: string | undefined;
  readonly "aria-label"?: string | undefined;
  readonly "data-slot"?: string | undefined;
}
