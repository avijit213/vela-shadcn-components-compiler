// @ts-nocheck
import "./checkbox.css";
export function Checkbox({ checked, onChange, children }) {
    return (<label class="dh-check">
      <input type="checkbox" checked={checked} onInput={(event) => onChange(event.target.checked)}/>
      <span aria-hidden="true"/>
      {children}
    </label>);
}
