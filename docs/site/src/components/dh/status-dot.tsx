// @ts-nocheck
import "./status-dot.css";
export function Status({ state = "live", children }) {
    return (<span class="dh-status" data-state={state}>
      {children}
    </span>);
}
export function Example() {
    return (<div class="dh-status-row">
      <Status state="live">Operational</Status>
      <Status state="wait">Deploying</Status>
      <Status state="down">Down</Status>
      <Status state="off">Paused</Status>
    </div>);
}
