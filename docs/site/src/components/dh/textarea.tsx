// @ts-nocheck
import { effect, onMount, signal } from "vela";

import "./textarea.css";
/* A multi-line input that grows with its text, with a character counter and
   a send button under it.

   <Textarea label="Project details" limit={280} action="Send brief" value={text} onChange={setText} onSend={send} /> */
export function Textarea({ label, limit = 280, value, onChange, action = "Send", onSend, ...props }) {
    const area = { current: null };
    const used = value.length;
    /* Grows the box where the browser cannot do it alone. */
    effect(() => {
        if (CSS.supports("field-sizing", "content"))
            return;
        area.current.style.height = "auto";
        area.current.style.height = area.current.scrollHeight + "px";
    });
    return (<div class="dh-area" data-near={used >= limit * 0.9 && used < limit ? "" : undefined} data-full={used >= limit ? "" : undefined}>
      <label>
        <span>{label}</span>
        <textarea ref={area} rows={3} maxLength={limit} value={value} onInput={(event) => onChange(event.target.value)} {...props}/>
      </label>
      <footer>
        <small aria-live="polite">
          <b>{used}</b> / {limit}
        </small>
        <button type="button" onClick={onSend}>
          {action}
        </button>
      </footer>
    </div>);
}
export function Example() {
    const text = signal("We need a new site for our studio, with a small shop for prints.");
    return (<Textarea label="Project details" limit={280} action="Send brief" placeholder="Tell us what you have in mind" value={text()} onInput={setText}/>);
}
