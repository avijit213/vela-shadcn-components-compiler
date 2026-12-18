// @ts-nocheck
import "./text-field.css";
export function TextField({ label, ...props }) {
    return (<label class="dh-field">
      <span>{label}</span>
      <input {...props}/>
    </label>);
}
