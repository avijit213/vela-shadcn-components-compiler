// @ts-nocheck
import "./bento-grid.css";
import "./badge.css";
const releases = [
    { name: "Landing page", status: "Live", tone: "green" },
    { name: "Pricing update", status: "Beta", tone: "blue" },
    { name: "Checkout flow", status: "Draft" },
];
const alerts = [
    { name: "Email digest", on: true },
    { name: "Push alerts", on: false },
];
const weeks = [42, 58, 50, 71, 64, 83, 100];
function Card({ wide, art, artClass = "", title, children }) {
    return (<article class={"dh-bgrid-card" + (wide ? " dh-bgrid-card--wide" : "")}>
      <div class={"dh-bgrid-art " + artClass}>{art}</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>);
}
export function BentoGrid() {
    return (<section class="dh-bgrid">
      <div class="dh-bgrid-head">
        <h2>Everything in its place</h2>
        <p>Five small things in one tidy grid.</p>
      </div>
      <div class="dh-bgrid-grid">
        <Card wide title="One list for every release" art={<ul class="dh-bgrid-rows">
              {releases.map((release) => (<li key={release.name}>
                  <span>{release.name}</span>
                  <span class={"dh-badge" + (release.tone ? " dh-badge--" + release.tone : "")}>{release.status}</span>
                </li>))}
            </ul>}>
          See what is live, what is in beta and what is still a draft.
        </Card>
        <Card title="Quiet by default" art={<ul class="dh-bgrid-rows">
              {alerts.map((alert) => (<li key={alert.name}>
                  <span>{alert.name}</span>
                  <i class="dh-bgrid-switch" data-on={alert.on ? "" : undefined}/>
                </li>))}
            </ul>}>
          One summary a day. Turn on more if you want it.
        </Card>
        <Card title="Shipped on time" artClass="dh-bgrid-art--figure" art={<>
              <strong>98.2%</strong>
              <div class="dh-bgrid-bars" aria-hidden>
                {weeks.map((height, index) => (<i key={index} style={{ "--h": height + "%" }}/>))}
              </div>
            </>}>
          Up from 91% last month.
        </Card>
        <Card title="A key for everything" art={<div class="dh-bgrid-keys" aria-hidden>
              <kbd>⌘</kbd>
              <kbd>K</kbd>
            </div>}>
          Search, jump and ship without the mouse.
        </Card>
        <Card title="In your colour" artClass="dh-bgrid-art--bleed" art={<div class="dh-bgrid-dither" aria-hidden/>}>
          Change one value and every part follows.
        </Card>
      </div>
    </section>);
}
