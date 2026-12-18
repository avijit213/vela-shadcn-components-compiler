// @ts-nocheck
import { effect, onMount, signal } from "vela";

import "./logo-sheet.css";
export function LogoSheet({ logo = "/blocks/logosheet-mark.svg", size = 256, title = "Logo design", credit, rights, onLogo }) {
    const input = { current: null };
    const shown = signal(logo);
    const white = signal(false);
    const over = signal(false);
    effect(() => () => shown().startsWith("blob:") && URL.revokeObjectURL(shown()));
    function use(file) {
        if (!file || !file.type.startsWith("image/"))
            return;
        shown.set(URL.createObjectURL(file));
        onLogo?.(file);
    }
    return (<section class="dh-logosheet" data-white={white() ? "" : undefined} style={{ "--dh-logosheet-size": size + "px" }}>
      <p class="dh-logosheet-title">{title}</p>
      <div class="dh-logosheet-stage">
        <i class="dh-logosheet-guides" aria-hidden="true"/>
        <span class="dh-logosheet-rule" data-rule="unit">1X</span>
        <span class="dh-logosheet-rule" data-rule="height">h = {size}px</span>
        <span class="dh-logosheet-rule" data-rule="width">w = {size}px</span>
        <span class="dh-logosheet-rule" data-rule="side">1X</span>
        <label class="dh-logosheet-tile" data-over={over() ? "" : undefined} onDragOver={(event) => {
            event.preventDefault();
            over.set(true);
        }} onDragLeave={() => over.set(false)} onDrop={(event) => {
            event.preventDefault();
            over.set(false);
            use(event.dataTransfer.files[0]);
        }}>
          <input type="file" accept="image/*" ref={input} onInput={(event) => use(event.target.files[0])}/>
          <img src={shown()} alt="Your logo"/>
          <span>Drop a logo, or click to choose one</span>
        </label>
      </div>
      <div class="dh-logosheet-tools">
        <button type="button" onClick={() => input.current.click()}>
          Upload logo
        </button>
        <button type="button" aria-pressed={white()} onClick={() => white.set(!white())}>
          Make it white
        </button>
      </div>
      <footer>
        <span>{credit}</span>
        <span>{rights}</span>
      </footer>
    </section>);
}
