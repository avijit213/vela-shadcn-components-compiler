// @ts-nocheck
import { signal } from "vela";

import "./pricing.css";
const plans = [
    { name: "Solo", art: "dots", monthly: "£4", yearly: "£40",
        about: "One workspace, unlimited notes and a week of history." },
    { name: "Team", art: "rings", monthly: "£8", yearly: "£80", popular: true,
        about: "Unlimited workspaces, shared decisions and a year of history." },
    { name: "Company", art: "grid", monthly: "£16", yearly: "£160",
        about: "Single sign-on, an audit log and history that never expires." },
];
export function Pricing() {
    const period = signal("yearly");
    return (<section class="dh-pricing">
      <header class="dh-pricing-head">
        <div>
          <h2>Plans</h2>
          <p>Move up when your team grows.</p>
        </div>
        <div class="dh-pricing-switch" role="radiogroup" aria-label="Billing period">
          <button type="button" role="radio" aria-checked={period() === "monthly"} onClick={() => period.set("monthly")}>
            Monthly
          </button>
          <button type="button" role="radio" aria-checked={period() === "yearly"} onClick={() => period.set("yearly")}>
            Yearly <span>2 months free</span>
          </button>
        </div>
      </header>
      <div class="dh-pricing-plans">
        {plans.map((plan) => (<article key={plan.name}>
            <div class={"dh-pricing-art dh-pricing-art--" + plan.art} aria-hidden="true"/>
            {plan.popular && <span class="dh-pricing-flag">Popular</span>}
            <div class="dh-pricing-body">
              <div class="dh-pricing-title">
                <h3>{plan.name}</h3>
                <p class="dh-pricing-price">
                  <b>{plan[period()]}</b> {period() === "yearly" ? "a year" : "a month"}
                </p>
              </div>
              <p>{plan.about}</p>
              <a class={plan.popular ? "dh-pricing-primary" : undefined} href="#">
                Choose {plan.name}
              </a>
            </div>
          </article>))}
      </div>
      <p class="dh-pricing-foot">
        More than 200 people? <a href="#">Talk to us about Enterprise</a>.
      </p>
    </section>);
}
