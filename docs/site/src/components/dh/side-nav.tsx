// @ts-nocheck
import { effect, onMount } from "vela";

import "./side-nav.css";
export function SideNav({ groups, current, onNavigate, label = "Sections" }) {
    const nav = { current: null };
    const first = { current: true };
    effect(() => {
        const element = nav.current;
        const place = (animate) => {
            const chosen = element.querySelector("a[aria-current]");
            if (!chosen)
                return;
            element.toggleAttribute("data-still", !animate);
            element.style.setProperty("--dh-sidenav-top", chosen.offsetTop + "px");
            element.setAttribute("data-ready", "");
        };
        place(!first.current);
        first.current = false;
        const watcher = new ResizeObserver(() => place(false));
        watcher.observe(element);
        return () => watcher.disconnect();
    });
    return (<nav class="dh-sidenav" aria-label={label} ref={nav}>
      {groups.map((group) => (<div key={group.title} style={{ display: "contents" }}>
          <p>{group.title}</p>
          {group.items.map((item) => (<a key={item.href} href={item.href} aria-current={item.href === current ? "page" : undefined} onClick={(event) => onNavigate?.(item.href, event)}>
              {item.label}
              {item.tag && <b>{item.tag}</b>}
            </a>))}
        </div>))}
    </nav>);
}
