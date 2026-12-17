import type { Child } from "vela";

/**
 * Common props accepted by lightweight Lucide-compatible SVG icon shims.
 */
export interface IconProps {
  readonly class?: string | undefined;
  readonly size?: number | undefined;
}

/** Close (`X`) icon shim compatible with `lucide-react`'s `X` component. */
export function XIcon(props: IconProps): Child {
  const size = props.size ?? 16;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={props.class}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

/** Checkmark icon shim compatible with `lucide-react`'s `Check` component. */
export function CheckIcon(props: IconProps): Child {
  const size = props.size ?? 16;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={props.class}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** Downward chevron icon shim compatible with `lucide-react`'s `ChevronDown` component. */
export function ChevronDownIcon(props: IconProps): Child {
  const size = props.size ?? 16;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={props.class}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** Magnifying glass icon shim compatible with `lucide-react`'s `Search` component. */
export function SearchIcon(props: IconProps): Child {
  const size = props.size ?? 16;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={props.class}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
