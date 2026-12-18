// @ts-nocheck
import "./boat-loader.css";
export function BoatLoader({ label = "Loading" }) {
    return (<div class="dh-boat" role="status" aria-label={label}>
      <div class="dh-boat-model" aria-hidden>
        <i class="dh-boat-side"/>
        <i class="dh-boat-front"/>
        <i class="dh-boat-deck"/>
      </div>
      <span class="dh-boat-sea" aria-hidden>
        <i /><i /><i /><i /><i />
      </span>
    </div>);
}
