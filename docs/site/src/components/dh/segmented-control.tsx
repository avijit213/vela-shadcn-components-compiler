// @ts-nocheck
import { effect, onMount } from "vela";

import "./segmented-control.css";
export function SegmentedControl({ options, value, onChange, label }) {
    const group = { current: null };
    const first = { current: true };
    effect(() => {
        const element = group.current;
        const place = (animate) => {
            const picked = element.querySelector('[aria-checked="true"]');
            if (!picked)
                return;
            element.toggleAttribute("data-still", !animate);
            element.style.setProperty("--dh-seg-left", picked.offsetLeft + "px");
            element.style.setProperty("--dh-seg-width", picked.offsetWidth + "px");
            element.setAttribute("data-ready", "");
        };
        place(!first.current);
        first.current = false;
        const watcher = new ResizeObserver(() => place(false));
        watcher.observe(element);
        return () => watcher.disconnect();
    });
    return (<div class="dh-seg" role="radiogroup" aria-label={label} ref={group}>
      {options.map((option) => (<button key={option} type="button" role="radio" aria-checked={option === value} onClick={() => onChange(option)}>
          {option}
        </button>))}
    </div>);
}
