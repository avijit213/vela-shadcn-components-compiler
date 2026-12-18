// @ts-nocheck
import { signal } from "vela";
import { useStableId } from "vela/ui";

import "./mobile-nav.css";
/* A phone-width top bar with a menu button that folds into a close mark and
   opens the navigation over the page.

   <MobileNav brand="Logoipsum" links={[{ label: "Pricing", href: "/pricing" }]} action={{ label: "Get started", href: "/start" }}>
     the page
   </MobileNav> */
export function MobileNav({ brand, home = "#", links, action, second, children }) {
    const id = useStableId();
    const toggle = { current: null };
    const open = signal(false);
    return (<div class="dh-mnav" onKeyDown={(event) => {
            if (event.key !== "Escape" || !open())
                return;
            open.set(false);
            toggle.current.focus();
        }}>
      <header class="dh-mnav-bar">
        <a class="dh-mnav-brand" href={home}>
          {brand}
        </a>
        <button type="button" class="dh-mnav-toggle" ref={toggle} aria-label={open() ? "Close menu" : "Menu"} aria-expanded={open()} aria-controls={id} onClick={() => open.set(!open())}>
          <i />
          <i />
          <i />
        </button>
      </header>
      <nav class="dh-mnav-panel" id={id} aria-label="Main" onClick={(event) => event.target.closest("a") && open.set(false)}>
        <ul>
          {links.map((link) => (<li key={link.label}>
              <a href={link.href}>{link.label}</a>
            </li>))}
        </ul>
        <div class="dh-mnav-actions">
          {action && (<a class="dh-mnav-button" href={action.href}>
              {action.label}
            </a>)}
          {second && (<a class="dh-mnav-button" data-kind="quiet" href={second.href}>
              {second.label}
            </a>)}
        </div>
      </nav>
      <div class="dh-mnav-page">{children}</div>
    </div>);
}
export function Example() {
    return (<MobileNav brand="Logoipsum" links={[
            { label: "Product", href: "#" },
            { label: "Pricing", href: "#" },
            { label: "Customers", href: "#" },
            { label: "Journal", href: "#" },
        ]} action={{ label: "Get started", href: "#" }} second={{ label: "Sign in", href: "#" }}>
      <p>Design that is ready to ship</p>
      <span>Press the menu button to open the navigation.</span>
      <a class="dh-mnav-button" href="#">
        Start free
      </a>
    </MobileNav>);
}
