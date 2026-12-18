// @ts-nocheck
import "./grid-beams.css";
export function GridBeams({ children }) {
    return (<section class="dh-beams">
      <div class="dh-beams-art" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
      </div>
      <div class="dh-beams-content">{children}</div>
    </section>);
}
