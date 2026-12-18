// @ts-nocheck
import "./toggle.css";
export function Toggle({ checked, onChange, label }) {
    return (<button class="dh-toggle" type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}>
      <span />
    </button>);
}
