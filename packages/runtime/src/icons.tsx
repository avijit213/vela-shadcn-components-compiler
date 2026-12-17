import type { Child } from "vela";

/**
 * Common props accepted by lightweight Lucide-compatible SVG icon shims.
 */
export interface IconProps {
  readonly class?: string | undefined;
  readonly className?: string | undefined;
  readonly size?: number | undefined;
}

function makeIcon(
  paths: readonly string[],
  circles: readonly { cx: number; cy: number; r: number }[] = [],
) {
  return function LucideShim(props: IconProps): Child {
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
        class={props.class ?? props.className}
      >
        {circles.map((c) => (
          <circle cx={c.cx} cy={c.cy} r={c.r} />
        ))}
        {paths.map((d) => (
          <path d={d} />
        ))}
      </svg>
    );
  };
}

export const XIcon = makeIcon(["M18 6 6 18", "m6 6 12 12"]);
export const CheckIcon = makeIcon(["M20 6 9 17l-5-5"]);
export const ChevronDownIcon = makeIcon(["m6 9 6 6 6-6"]);
export const ChevronUpIcon = makeIcon(["m18 15-6-6-6 6"]);
export const ChevronLeftIcon = makeIcon(["m15 18-6-6 6-6"]);
export const ChevronRightIcon = makeIcon(["m9 18 6-6-6-6"]);
export const ChevronsUpDownIcon = makeIcon(["m7 15 5 5 5-5", "m7 9 5-5 5 5"]);
export const SearchIcon = makeIcon(["m21 21-4.3-4.3"], [{ cx: 11, cy: 11, r: 8 }]);
export const CircleIcon = makeIcon([], [{ cx: 12, cy: 12, r: 10 }]);
export const MinusIcon = makeIcon(["M5 12h14"]);
export const PlusIcon = makeIcon(["M5 12h14", "M12 5v14"]);
export const MoreHorizontalIcon = makeIcon(
  [],
  [
    { cx: 12, cy: 12, r: 1 },
    { cx: 19, cy: 12, r: 1 },
    { cx: 5, cy: 12, r: 1 },
  ],
);
export const MoreVerticalIcon = makeIcon(
  [],
  [
    { cx: 12, cy: 12, r: 1 },
    { cx: 12, cy: 5, r: 1 },
    { cx: 12, cy: 19, r: 1 },
  ],
);
export const PanelLeftIcon = makeIcon([
  "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  "M9 3v18",
]);
export const Loader2Icon = makeIcon(["M21 12a9 9 0 1 1-6.219-8.56"]);
export const AlertCircleIcon = makeIcon(["M12 8v4", "M12 16h.01"], [{ cx: 12, cy: 12, r: 10 }]);
export const InfoIcon = makeIcon(["M12 16v-4", "M12 8h.01"], [{ cx: 12, cy: 12, r: 10 }]);
export const ArrowLeftIcon = makeIcon(["m12 19-7-7 7-7", "M19 12H5"]);
export const ArrowRightIcon = makeIcon(["M5 12h14", "m12 5 7 7-7 7"]);
export const CopyIcon = makeIcon([
  "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
  "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z",
]);
export const GripVerticalIcon = makeIcon(
  [],
  [
    { cx: 9, cy: 12, r: 1 },
    { cx: 9, cy: 5, r: 1 },
    { cx: 9, cy: 19, r: 1 },
    { cx: 15, cy: 12, r: 1 },
    { cx: 15, cy: 5, r: 1 },
    { cx: 15, cy: 19, r: 1 },
  ],
);
export const CalendarIcon = makeIcon([
  "M8 2v4",
  "M16 2v4",
  "M3 10h18",
  "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
]);
export const SunIcon = makeIcon(
  [
    "M12 2v2",
    "M12 20v2",
    "m4.93 4.93 1.41 1.41",
    "m17.66 17.66 1.41 1.41",
    "M2 12h2",
    "M20 12h2",
    "m6.34 17.66-1.41 1.41",
    "m19.07 4.93-1.41 1.41",
  ],
  [{ cx: 12, cy: 12, r: 4 }],
);
export const MoonIcon = makeIcon(["M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"]);
export const EyeIcon = makeIcon(
  ["M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"],
  [{ cx: 12, cy: 12, r: 3 }],
);
export const EyeOffIcon = makeIcon([
  "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",
  "m2 2 20 20",
]);
export const TrashIcon = makeIcon([
  "M3 6h18",
  "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",
  "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",
]);
export const GenericIcon = makeIcon([], [{ cx: 12, cy: 12, r: 8 }]);
