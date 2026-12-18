// @ts-nocheck
import { signal } from "vela";

import "./error-pages.css";
const sample = [
    {
        label: "404",
        code: "404",
        title: "This page is not here",
        text: "The link may be old, or the page has moved.",
        actions: [
            { label: "Back to home", href: "#" },
            { label: "Search the site", href: "#" },
        ],
    },
    {
        label: "500",
        code: "500",
        title: "Something broke on our side",
        text: "We have been told. Trying again in a minute usually works.",
        actions: [
            { label: "Try again", href: "#" },
            { label: "Check status", href: "#" },
        ],
    },
    {
        label: "Maintenance",
        code: "15:00",
        title: "Back at 15:00 UTC",
        text: "We are making a few changes. Nothing of yours is lost.",
        actions: [{ label: "Check status", href: "#", quiet: true }],
    },
];
/* One error page: a big quiet figure, a title, one line and its actions.
   The first action is the main one unless it is marked quiet. */
export function ErrorPage({ code, title, text, actions = [] }) {
    return (<div class="dh-oops-page">
      <p class="dh-oops-code" aria-hidden="true">{code}</p>
      <h2>{title}</h2>
      <p>{text}</p>
      <div class="dh-oops-actions">
        {actions.map((action, index) => (<a class={index === 0 && !action.quiet ? "dh-oops-main" : undefined} href={action.href} key={action.label}>
            {action.label}
          </a>))}
      </div>
    </div>);
}
/* All the pages behind a switch, for showing them off. On a real site, render
   one ErrorPage inside the section and card and leave the switch out. */
export function ErrorPages({ pages = sample, start = 0 }) {
    const chosen = signal(start);
    return (<section class="dh-oops">
      <div class="dh-oops-card">
        <div class="dh-oops-switch" role="group" aria-label="Which page" style={{ "--i": chosen() }}>
          {pages.map((page, index) => (<button type="button" aria-pressed={index === chosen()} key={page.label} onClick={() => chosen.set(index)}>
              {page.label}
            </button>))}
        </div>
        <ErrorPage key={chosen()} {...pages[chosen()]}/>
      </div>
    </section>);
}
export function Example() {
    return <ErrorPages />;
}
