// @ts-nocheck
import "./cta-banner.css";
/* <CtaBanner title="Ready when you are" text="Start free for 14 days." action="Start free" href="/sign-up" other="Talk to us" otherHref="/contact" notes={["14 days free", "No card"]} /> */
export function CtaBanner({ title, text, action, href = "#", other, otherHref = "#", notes = [] }) {
    return (<section class="dh-cta">
      <div class="dh-cta-panel">
        <div class="dh-cta-fill" aria-hidden="true"/>
        <div class="dh-cta-text">
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <div class="dh-cta-actions">
          <a class="dh-cta-main" href={href}>
            {action}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3.5 8h9M8.5 4l4 4-4 4"/>
            </svg>
          </a>
          {other && (<a class="dh-cta-other" href={otherHref}>
              {other}
            </a>)}
        </div>
        {notes.length > 0 && (<p class="dh-cta-note">
            {notes.map((note, index) => [index > 0 && <i key={"dot" + index}/>, " ", note, " "])}
          </p>)}
      </div>
    </section>);
}
export function Example() {
    return (<CtaBanner title="Ready when you are" text="Start free for 14 days. No card needed, and you can leave whenever you like." action="Start free" other="Talk to us" notes={["14 days free", "No card", "Cancel in two clicks"]}/>);
}
