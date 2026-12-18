// @ts-nocheck
import "./timeline.css";
const words = { done: "Done", now: "In progress", next: "Upcoming" };
/* <Timeline steps={[{ title: "Brief approved", when: "2 Mar", date: "2026-03-02", state: "done" }]} />
   A step's state is "done", "now" or "next". */
export function Timeline({ steps }) {
    return (<ol class="dh-timeline">
      {steps.map((step) => (<li key={step.title} data-state={step.state} aria-current={step.state === "now" ? "step" : undefined}>
          <span class="dh-timeline-mark" aria-hidden="true">
            {step.state === "done" && (<svg viewBox="0 0 12 12">
                <path d="M2.75 6.25 5 8.5l4.25-5"/>
              </svg>)}
          </span>
          <p>
            {step.title} <span class="dh-timeline-note">{words[step.state]}</span>
          </p>
          <time dateTime={step.date}>{step.when}</time>
          {step.text && <p class="dh-timeline-text">{step.text}</p>}
        </li>))}
    </ol>);
}
/* The timeline in a card, with the project's name, a status chip and a short
   bar that shows how many steps are done. */
export function TimelineCard({ title, status, note, steps }) {
    const done = steps.filter((step) => step.state === "done").length;
    return (<section class="dh-timeline-card">
      <header>
        <div>
          <h3>
            {title} {status && <em>{status}</em>}
          </h3>
          <p>{note}</p>
        </div>
        <span class="dh-timeline-meter" role="img" aria-label={done + " of " + steps.length + " steps done"}>
          <i style={{ "--done": done, "--of": steps.length }}/>
        </span>
      </header>
      <Timeline steps={steps}/>
    </section>);
}
const project = [
    { title: "Brief approved", when: "2 Mar", date: "2026-03-02", state: "done" },
    { title: "Design signed off", when: "9 Mar", date: "2026-03-09", state: "done" },
    { title: "Build", when: "16 Mar", date: "2026-03-16", state: "now", text: "Maya Okafor is working on the checkout pages." },
    { title: "Review with you", when: "24 Mar", date: "2026-03-24", state: "next" },
    { title: "Launch", when: "30 Mar", date: "2026-03-30", state: "next" },
];
export function Example() {
    return <TimelineCard title="Website redesign" status="On track" note="Logoipsum, launching 30 March" steps={project}/>;
}
