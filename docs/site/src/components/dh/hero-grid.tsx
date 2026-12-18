// @ts-nocheck
import "./hero-grid.css";
const clients = [
    { width: 32, height: 26 },
    { width: 121, height: 18 },
    { width: 29, height: 26 },
    { width: 57, height: 26 },
    { width: 110, height: 26 },
    { width: 120, height: 20 },
    { width: 31, height: 26 },
];
function Chevron({ d = "m6 9 6 6 6-6" }) {
    return (<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d}/>
    </svg>);
}
const Arrow = () => <Chevron d="m9 18 6-6-6-6"/>;
export function HeroGrid() {
    return (<section class="dh-grid">
      <div class="dh-grid-inner">
        <header class="dh-grid-nav">
          <a href="/"><img src="/blocks/grid-hero-logo.svg" alt="Logoipsum" width="120" height="21"/></a>
          <nav>
            <a href="#">Product <Chevron /></a>
            <a href="#">Docs <Chevron /></a>
            <a href="#">Pricing</a>
            <a href="#">Changelog</a>
          </nav>
          <a class="dh-grid-signin" href="#">Sign in</a>
          <a class="dh-grid-button dh-grid-button--small" href="#">Start free <Arrow /></a>
        </header>
        <div class="dh-grid-hero">
          <div>
            <h1>Know your numbers. Without building another dashboard.</h1>
            <div class="dh-grid-actions">
              <a class="dh-grid-button" href="#">Build your first report <Arrow /></a>
              <a class="dh-grid-ghost" href="#">Talk to sales</a>
            </div>
          </div>
          <p>
            Connect your data, track what matters and share live reports with your
            team, from the tools you already use or straight from ours.
          </p>
        </div>
        <div class="dh-grid-stage">
          <div class="dh-grid-window">
            <div class="dh-grid-screen">
              <div class="dh-grid-bar">
                <span><i /><i /><i /></span>
                <b>app.logoipsum.com</b>
              </div>
              <img src="/blocks/grid-hero-app.png" alt="The product: a dashboard with four figures and a chart of visitors over three months" width="2668" height="2824"/>
            </div>
          </div>
        </div>
        <figure class="dh-grid-quote">
          <figcaption>fieldnote</figcaption>
          <blockquote>
            “We replaced four reporting tools in a weekend. The numbers, the charts and the alerts just work.”
          </blockquote>
          <p><img src="/blocks/grid-hero-avatar.jpg" alt="" width="32" height="32"/> Jordan Ellis, Head of Data</p>
        </figure>
        <div class="dh-grid-trust">
          <p>Trusted by teams at the world’s leading companies.</p>
          <div>
            {clients.map((size, index) => (<img key={index} src={"/blocks/grid-hero-client-" + (index + 1) + ".svg"} alt="Logoipsum" {...size}/>))}
          </div>
        </div>
      </div>
    </section>);
}
