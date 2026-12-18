// @ts-nocheck
import "./spinner.css";
export function Spinner({ label = "Loading" }) {
    return <span class="dh-spinner" role="status" aria-label={label}/>;
}
export function SavingButton({ children = "Saving…" }) {
    return (<button class="dh-spinner-button" type="button" disabled>
      <span class="dh-spinner"/>
      {children}
    </button>);
}
