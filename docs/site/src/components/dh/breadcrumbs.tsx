// @ts-nocheck
import { effect, onMount, signal } from "vela";
import { useStableId } from "vela/ui";

import "./breadcrumbs.css";
/* A breadcrumb path. When there are more than "max" levels, the middle ones
   fold into a "…" button that opens them as a small menu.

   <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Logo files", href: "/files" }]} /> */
export function Breadcrumbs({ items, max = 3 }) {
    const id = useStableId();
    const more = { current: null };
    const open = signal(false);
    const fold = items.length > max;
    const folded = fold ? items.slice(1, items.length - (max - 1)) : [];
    const shown = fold ? items.slice(items.length - (max - 1)) : items.slice(1);
    const last = items[items.length - 1];
    onMount(() => {
        const away = (event) => {
            if (more.current && !more.current.contains(event.target))
                open.set(false);
        };
        document.addEventListener("pointerdown", away);
        return () => document.removeEventListener("pointerdown", away);
    });
    const keys = (event) => {
        const links = Array.from(more.current.querySelectorAll("ul a"));
        if (event.key === "Escape") {
            open.set(false);
            more.current.querySelector("button").focus();
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            open.set(true);
            const at = links.indexOf(document.activeElement);
            const step = event.key === "ArrowDown" ? 1 : -1;
            links[(at + step + links.length) % links.length].focus();
        }
    };
    const link = (item) => (<li key={item.label}>
      <a href={item.href} aria-current={item === last ? "page" : undefined}>
        {item.label}
      </a>
    </li>);
    return (<nav class="dh-crumbs" aria-label="Breadcrumb">
      <ol>
        {link(items[0])}
        {fold && (<li class="dh-crumbs-more" ref={more} onKeyDown={keys} onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    open.set(false);
            }}>
            <button type="button" aria-label={"Show " + folded.length + " more levels"} aria-expanded={open()} aria-controls={id} onClick={() => open.set(!open())}>
              …
            </button>
            <ul id={id}>{folded.map(link)}</ul>
          </li>)}
        {shown.map(link)}
      </ol>
    </nav>);
}
const file = "M4 1.500h4.500V5a1.500 1.500 0 0 0 1.500 1.500h3.500V13a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 13V3A1.500 1.500 0 0 1 4 1.500Zm6 .400 3.100 3.100H10V1.900Z";
export function Example() {
    const files = [
        ["logo-mark.svg", "12 KB"],
        ["logo-wordmark.svg", "18 KB"],
        ["brand-guide.pdf", "2.4 MB"],
    ];
    return (<div class="dh-crumbs-card">
      <Breadcrumbs items={[
            { label: "Home", href: "#" },
            { label: "Clients", href: "#" },
            { label: "Logoipsum", href: "#" },
            { label: "Projects", href: "#" },
            { label: "Brand refresh", href: "#" },
            { label: "Logo files", href: "#" },
        ]}/>
      <ul class="dh-crumbs-files">
        {files.map(([name, size]) => (<li key={name}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={file}/>
            </svg>
            <span>{name}</span>
            <em>{size}</em>
          </li>))}
      </ul>
      <p class="dh-crumbs-foot">
        3 files<span>Changed 2 hours ago</span>
      </p>
    </div>);
}
