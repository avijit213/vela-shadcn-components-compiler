// @ts-nocheck
import "./badge.css";
export function Badge({ tone, children }) {
    const className = tone ? "dh-badge dh-badge--" + tone : "dh-badge";
    return <span class={className}>{children}</span>;
}
