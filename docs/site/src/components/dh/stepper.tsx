// @ts-nocheck
import "./stepper.css";
const words = { done: "Completed", active: "Current step", next: "Up next" };
/* The steps of a longer flow. steps is a list of names, and current is the
   number of the step the person is on, counting from 0.

   <Stepper steps={["Services", "Budget", "Timeline", "Details"]} current={2} /> */
export function Stepper({ steps, current, label = "Progress" }) {
    return (<ol class="dh-stepper" aria-label={label}>
      {steps.map((step, index) => {
            const state = index < current ? "done" : index === current ? "active" : "next";
            return (<li key={step} data-state={state === "next" ? undefined : state} aria-current={state === "active" ? "step" : undefined}>
            <i>
              {state === "done" ? (<svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.500 6.300 5 8.700l4.500-5.200"/>
                </svg>) : (index + 1)}
            </i>
            <span>
              {step} <small>{words[state]}</small>
            </span>
          </li>);
        })}
    </ol>);
}
export function Example() {
    return (<section class="dh-stepper-card">
      <Stepper steps={["Services", "Budget", "Timeline", "Details"]} current={2}/>
      <div>
        <h3>When should we start?</h3>
        <p>Pick a rough date. We confirm the exact week once the brief is agreed.</p>
      </div>
      <footer>
        <button type="button">Back</button>
        <button type="button">Continue</button>
      </footer>
    </section>);
}
