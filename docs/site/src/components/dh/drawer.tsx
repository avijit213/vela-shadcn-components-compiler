// @ts-nocheck
import { effect, onMount, signal } from "vela";
import { useStableId } from "vela/ui";

import "./drawer.css";
/* A panel that slides in from the right, and from the bottom on a narrow
   screen. Give it open and onClose; children go in the scrolling middle.

   <Drawer open={open} onClose={close} title="Filters" confirm="Show results" onConfirm={apply}>…</Drawer> */
export function Drawer({ open, onClose, title, reset = "Reset", confirm = "Show results", onConfirm, children }) {
    const drawer = { current: null };
    const id = useStableId();
    /* Opening is at once. Closing slides away first. */
    effect(() => {
        const element = drawer.current;
        if (open()) {
            element.removeAttribute("data-closing");
            if (!element.open)
                element.showModal();
            /* Focus starts on the title, not on the first button. */
            element.querySelector("h2").focus();
            return;
        }
        if (!element.open)
            return;
        element.setAttribute("data-closing", "");
        const timer = setTimeout(() => {
            element.removeAttribute("data-closing");
            element.close();
        }, 200);
        return () => clearTimeout(timer);
    });
    const submit = (event) => {
        event.preventDefault();
        if (onConfirm)
            onConfirm(new FormData(event.currentTarget));
        onClose();
    };
    return (<dialog class="dh-drawer" ref={drawer} aria-labelledby={id} onCancel={(event) => {
            event.preventDefault();
            onClose();
        }} onClick={(event) => {
            if (event.target === drawer.current)
                onClose();
        }}>
      <form method="dialog" onSubmit={submit}>
        <button class="dh-drawer-grab" type="button" aria-label="Close" onClick={onClose}/>
        <header>
          <h2 id={id} tabindex={-1}>{title}</h2>
          <button class="dh-drawer-x" type="button" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 3l6 6M9 3l-6 6"/>
            </svg>
          </button>
        </header>
        <div class="dh-drawer-body">{children}</div>
        <footer>
          <button class="dh-drawer-btn" type="reset">
            {reset}
          </button>
          <button class="dh-drawer-btn" type="submit" data-tone="primary">
            {confirm}
          </button>
        </footer>
      </form>
    </dialog>);
}
const projects = [
    { name: "Q4 launch plan", owner: "Maya Okafor", status: "Active", kind: "good" },
    { name: "Brand refresh", owner: "Jonas Weber", status: "Active", kind: "good" },
    { name: "Help centre", owner: "Maya Okafor", status: "Paused", kind: "warn" },
];
export function Example() {
    const open = signal(false);
    return (<div class="dh-drawer-demo">
      <div class="dh-drawer-card">
        <header>
          <h3>Projects</h3>
          <button class="dh-drawer-btn" type="button" onClick={() => open.set(true)}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 5.750A.75.750 0 0 1 3.750 5h12.500a.75.750 0 0 1 0 1.500H3.750A.75.750 0 0 1 3 5.750Zm2.500 4.250a.75.750 0 0 1 .75-.75h7.500a.75.750 0 0 1 0 1.500h-7.500A.75.750 0 0 1 5.500 10Zm2.500 4.250a.75.750 0 0 1 .75-.75h2.500a.75.750 0 0 1 0 1.500h-2.500a.75.750 0 0 1-.75-.75Z"/>
            </svg>
            Filters
            <em>2</em>
          </button>
        </header>
        <ul>
          {projects.map((project) => (<li key={project.name}>
              <b>{project.name}</b>
              <span>{project.owner}</span>
              <small data-kind={project.kind}>{project.status}</small>
            </li>))}
        </ul>
      </div>

      <Drawer open={open()} onClose={() => open.set(false)} title="Filters">
        <fieldset>
          <legend>Status</legend>
          <label>
            <input type="checkbox" name="status" value="active" defaultChecked/> Active <small>24</small>
          </label>
          <label>
            <input type="checkbox" name="status" value="paused" defaultChecked/> Paused <small>6</small>
          </label>
          <label>
            <input type="checkbox" name="status" value="archived"/> Archived <small>112</small>
          </label>
        </fieldset>
        <fieldset>
          <legend>Owner</legend>
          <label>
            <input type="radio" name="owner" value="anyone" defaultChecked/> Anyone
          </label>
          <label>
            <input type="radio" name="owner" value="maya"/> Maya Okafor
          </label>
          <label>
            <input type="radio" name="owner" value="team"/> My team
          </label>
        </fieldset>
      </Drawer>
    </div>);
}
