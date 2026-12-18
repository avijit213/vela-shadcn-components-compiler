// @ts-nocheck
import "./empty-state.css";
/* <EmptyState title="No projects yet" text="Start your first one…" action="New project" onAction={create} other="Import" otherHref="/import" /> */
export function EmptyState({ title, text, action, onAction, other, otherHref = "#" }) {
    return (<div class="dh-empty">
      <div class="dh-empty-top" aria-hidden="true"/>
      <div class="dh-empty-art" aria-hidden="true">
        <span />
        <span />
        <span>
          <i />
          <b />
          <b />
        </span>
      </div>
      <p class="dh-empty-title">{title}</p>
      <p class="dh-empty-text">{text}</p>
      {(action || other) && (<div class="dh-empty-actions">
          {action && (<button class="dh-empty-action" type="button" onClick={onAction}>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 2.5v7M2.5 6h7"/>
              </svg>
              {action}
            </button>)}
          {other && (<a class="dh-empty-other" href={otherHref}>
              {other}
            </a>)}
        </div>)}
    </div>);
}
export function Example() {
    return <EmptyState title="No projects yet" text="Start your first one and it will show up here." action="New project" other="Import"/>;
}
