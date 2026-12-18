// @ts-nocheck
import { signal } from "vela";

import "./dock.css";
const reach = 100;
const growth = 0.4;
export function Dock({ apps, label = "Apps", onOpen }) {
    const dock = { current: null };
    const centres = { current: [] };
    const width = { current: 0 };
    const scales = signal(null);
    const opening = signal(null);
    function measure() {
        centres.current = [...dock.current.children].map((app) => app.offsetLeft + app.offsetWidth / 2);
        width.current = dock.current.offsetWidth;
    }
    function move(event) {
        if (event.pointerType !== "mouse")
            return;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches)
            return;
        if (!scales())
            measure();
        const box = dock.current.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width * width.current;
        scales.set(centres.current.map((centre) => {
            const away = Math.min(Math.abs(x - centre) / reach, 1);
            return 1 + growth * (Math.cos(away * Math.PI) + 1) / 2;
        }));
    }
    return (<nav class="dh-dock" aria-label={label} ref={dock} data-near={scales() ? "" : undefined} onPointerMove={move} onPointerLeave={() => scales.set(null)}>
      {apps.map((app, index) => (<a key={app.name} href={app.href ?? "#"} data-running={app.running ? "" : undefined} data-opening={opening() === app.name ? "" : undefined} style={scales() ? { "--dh-dock-scale": scales()[index].toFixed(3) } : undefined} onClick={(event) => {
                if (!app.href)
                    event.preventDefault();
                opening.set(app.name);
                onOpen?.(app);
            }} onAnimationEnd={() => opening.set(null)}>
          <img src={app.icon} alt={app.name} width="44" height="44"/>
          <span aria-hidden="true">{app.name}</span>
        </a>))}
    </nav>);
}
