// @ts-nocheck
import "./hero.css";
import "./button.css";
import { Logo } from "./logo";
const links = ["About", "Features", "What you get", "Pricing"];
export function Hero() {
    return (<section class="dh-hero">
      <div class="dh-hero-scene">
        <header class="dh-hero-nav">
          <a class="dh-hero-brand" href="/"><Logo class="dh-hero-logo"/></a>
          <nav>
            {links.map((link) => (<a key={link} href="#">{link}</a>))}
          </nav>
          <div class="dh-hero-account">
            <a href="#">Log in</a>
            <a class="dh-button" href="#">Get started</a>
          </div>
        </header>
        <div class="dh-hero-body">
          <h1>Your servers deserve a clearer view.</h1>
          <p>
            Logoipsum shows every project, machine and deploy in one place your
            whole team can read.
          </p>
          <a class="dh-button" href="#">Get started free</a>
        </div>
        <div class="dh-hero-shot">
          <img src="/blocks/hero-dashboard.jpg" alt="The product: a projects table showing each project's stack, machine, domain and status" width="2000" height="1257"/>
        </div>
      </div>
      <div class="dh-hero-intro">
        <p class="dh-hero-tag">Intro</p>
        <p>
          Logoipsum is a control panel built for teams without an ops person.
          Projects, machines and deploys sit in one place, under one login.
        </p>
        <p>
          Every project shows where it runs and who deployed it. When something
          goes down, you know which machine to look at.
        </p>
      </div>
    </section>);
}
