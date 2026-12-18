// @ts-nocheck
import "./progress-bar.css";
export function ProgressBar({ label, value }) {
    const percent = Math.max(0, Math.min(100, Math.round(value)));
    return (<div class="dh-progress">
      <div class="dh-progress-head">
        <span>{label}</span>
        <span>{percent}%</span>
      </div>
      <div class="dh-progress-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <i style={{ width: percent + "%" }}/>
      </div>
    </div>);
}
