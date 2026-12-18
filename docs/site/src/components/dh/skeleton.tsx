// @ts-nocheck
import "./skeleton.css";
export function Skeleton({ lines = [45, 90, 70] }) {
    return (<div class="dh-skeleton" role="status" aria-label="Loading">
      <i class="dh-skeleton-circle"/>
      <div>
        {lines.map((width, index) => (<i key={index} style={{ width: width + "%" }}/>))}
      </div>
    </div>);
}
