// @ts-nocheck
import { effect, onMount, signal } from "vela";

import "./toast.css";
/* One toast. It calls onDone after four seconds, unless the pointer or the
   keyboard is on it.

   <Toast kind="bad" action="Try again" onAction={retry} onDone={clear}>Could not save</Toast> */
export function Toast({ kind = "info", action, onAction, onDone, children }) {
    const held = signal(false);
    effect(() => {
        if (held() || !onDone)
            return;
        const timer = setTimeout(onDone, 4000);
        return () => clearTimeout(timer);
    });
    return (<div class="dh-toast" data-kind={kind} role={kind === "bad" ? "alert" : "status"} onPointerEnter={() => held.set(true)} onPointerLeave={() => held.set(false)} onFocus={() => held.set(true)} onBlur={() => held.set(false)}>
      <span>{children}</span>
      {action && (<button type="button" onClick={onAction}>
          {action}
        </button>)}
    </div>);
}
const samples = [
    { label: "Invite", kind: "info", text: "Invite sent to Maya Okafor", action: "Undo" },
    { label: "Publish", kind: "bad", text: "Could not publish", action: "Try again" },
    { label: "Save", kind: "good", text: "Changes saved", tone: "primary" },
];
export function Example() {
    const toast = signal({ id: 0, kind: "good", text: "Changes saved", stay: true });
    const clear = () => toast.set(null);
    return (<div class="dh-toast-demo">
      <div class="dh-toast-card">
        <header>
          <h3>Workspace</h3>
          <em>Draft</em>
        </header>
        <label>
          <span>Name</span>
          <input type="text" defaultValue="Logoipsum studio"/>
        </label>
        <footer>
          {samples.map((sample) => (<button class="dh-toast-btn" type="button" data-tone={sample.tone} key={sample.label} onClick={() => toast.set({ ...sample, id: Date.now() })}>
              {sample.label}
            </button>))}
        </footer>
      </div>
      <div class="dh-toast-area" aria-live="polite">
        {toast() && (<Toast key={toast().id} kind={toast().kind} action={toast().action} onAction={clear} onDone={toast().stay ? undefined : clear}>
            {toast().text}
          </Toast>)}
      </div>
    </div>);
}
