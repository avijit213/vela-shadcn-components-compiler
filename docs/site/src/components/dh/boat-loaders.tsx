// @ts-nocheck
import "./boat-loaders.css";
const inside = {
    swell: (<>
      <i class="dh-sail-boat" aria-hidden="true"/>
      <span class="dh-sail-sea" aria-hidden="true"/>
    </>),
    build: (<span class="dh-sail-kit" aria-hidden="true">
      <i class="dh-sail-hull"/>
      <i class="dh-sail-mast"/>
      <i class="dh-sail-jib"/>
      <i class="dh-sail-main"/>
    </span>),
    fleet: (<>
      <i class="dh-sail-boat" aria-hidden="true"/>
      <i class="dh-sail-boat" aria-hidden="true"/>
      <i class="dh-sail-boat" aria-hidden="true"/>
    </>),
    voyage: (<span class="dh-sail-route" aria-hidden="true">
      <i class="dh-sail-boat"/>
    </span>),
};
/* kind is "swell", "build", "fleet" or "voyage". Its size follows the font size around it. */
export function BoatLoader({ kind = "swell", label = "Loading" }) {
    return (<div class={"dh-sail dh-sail--" + kind} role="status" aria-label={label}>
      {inside[kind]}
    </div>);
}
