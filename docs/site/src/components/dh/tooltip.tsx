// @ts-nocheck
import { effect, onMount, signal } from "vela";
import { useStableId } from "vela/ui";

import "./tooltip.css";
/* A hint for one control. It shows on hover and on keyboard focus.

   peek shows it without a hover, as an example.

   <Tooltip text="Copy link"><button aria-label="Copy link">…</button></Tooltip> */
export function Tooltip({ text, keys, peek = false, children }) {
    const id = useStableId();
    return (<span class="dh-tip" data-peek={peek() ? "" : undefined}>
      {cloneElement(children, { "aria-describedby": id })}
      <span class="dh-tip-bubble" role="tooltip" id={id}>
        {text} {keys && <kbd>{keys}</kbd>}
      </span>
    </span>);
}
/* A small panel under a button. It closes on Escape or a click outside.

   <Popover label="Share" title="Share this page">…</Popover> */
export function Popover({ label, title, note, defaultOpen = false, children }) {
    const open = signal(defaultOpen);
    const root = { current: null };
    const button = { current: null };
    const id = useStableId();
    effect(() => {
        if (!open())
            return;
        const away = (event) => {
            if (!root.current.contains(event.target))
                open.set(false);
        };
        document.addEventListener("pointerdown", away);
        return () => document.removeEventListener("pointerdown", away);
    });
    const keys = (event) => {
        if (event.key !== "Escape" || !open())
            return;
        open.set(false);
        button.current.focus();
    };
    return (<span class="dh-pop" ref={root} onKeyDown={keys}>
      <button class="dh-tip-btn" type="button" data-tone="primary" ref={button} aria-expanded={open()} aria-controls={id} onClick={() => open.set(!open())}>
        {label()}
      </button>
      <div class="dh-pop-panel" id={id} role="dialog" aria-label={title} data-open={open() ? "" : undefined}>
        <strong>{title}</strong>
        {children}
        {note && <footer>{note}</footer>}
      </div>
    </span>);
}
export function Example() {
    const link = "example.com/q4-plan";
    const label = signal("Copy");
    const peek = signal(true);
    /* The label changes on the click, before the clipboard answers. */
    const copy = () => {
        label.set("Copied");
        const failed = () => label.set("Copy failed");
        try {
            navigator.clipboard.writeText(link).catch(failed);
        }
        catch {
            failed();
        }
        setTimeout(() => label.set("Copy"), 1600);
    };
    return (<div class="dh-tip-demo" onPointerEnter={() => peek.set(false)}>
      <div class="dh-tip-bar">
        <i aria-hidden="true"/>
        <p>
          <b>Q4 launch plan</b>
          <span>Edited 2 minutes ago</span>
        </p>
        <Tooltip text="Copy link" keys="C" peek={peek()}>
          <button class="dh-tip-btn" type="button" data-icon="" aria-label="Copy link">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7.500 2A2.500 2.500 0 0 0 5 4.500V5h6.500A3.500 3.500 0 0 1 15 8.500V15h.500a2.500 2.500 0 0 0 2.500-2.500v-8A2.500 2.500 0 0 0 15.500 2h-8Z"/>
              <path d="M2 8.500A2.500 2.500 0 0 1 4.500 6h7A2.500 2.500 0 0 1 14 8.500v7a2.500 2.500 0 0 1-2.500 2.500h-7A2.500 2.500 0 0 1 2 15.500v-7Z"/>
            </svg>
          </button>
        </Tooltip>
        <Popover label="Share" title="Share this page" note={<>
              Anyone with the link <em>Can view</em>
            </>} defaultOpen>
          <p>Send the link to anyone who should see it.</p>
          <div class="dh-pop-row">
            <input type="text" value={link} readonly aria-label="Link"/>
            <button class="dh-pop-copy" type="button" onClick={copy}>
              {label()}
            </button>
          </div>
        </Popover>
      </div>
    </div>);
}
