// @ts-nocheck
import "./slider.css";
export function Slider({ value, onChange, min = 0, max = 100, label }) {
    const share = ((value - min) / (max - min)) * 100;
    return (<input class="dh-slider" type="range" min={min} max={max} value={value} aria-label={label} style={{ "--dh-value": share + "%" }} onInput={(event) => onChange(Number(event.target.value))}/>);
}
