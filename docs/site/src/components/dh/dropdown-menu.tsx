// @ts-nocheck
import { effect, onMount, signal } from "vela";
import { useStableId } from "vela/ui";

import "./dropdown-menu.css";
/* Filled 16px icons, as SVG paths. */
const icons = {
    edit: "M11.5 1.8a1.6 1.6 0 0 1 2.3 0l.4.4a1.6 1.6 0 0 1 0 2.3L6.1 12.6a1 1 0 0 1-.4.25l-3 1a.6.6 0 0 1-.76-.76l1-3a1 1 0 0 1 .25-.4l8.3-8.3Z",
    copy: "M5.5 1.5h6A2.5 2.5 0 0 1 14 4v6a1 1 0 0 1-1 1h-.5V5.5a2 2 0 0 0-2-2H4.5v-1a1 1 0 0 1 1-1ZM2 6.5A1.5 1.5 0 0 1 3.5 5h6A1.5 1.5 0 0 1 11 6.5v6A1.5 1.5 0 0 1 9.5 14h-6A1.5 1.5 0 0 1 2 12.5v-6Z",
    share: "M14.3 1.7a.6.6 0 0 1 .1.63l-4.6 11.5a.6.6 0 0 1-1.1.03L6.6 9.4 2.14 7.3a.6.6 0 0 1 .03-1.1l11.5-4.6a.6.6 0 0 1 .63.1Z",
    archive: "M1.5 3a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V3Zm1 3.5h11v5A2.5 2.5 0 0 1 11 14H5a2.5 2.5 0 0 1-2.5-2.5v-5Zm3.750 1.750a.75.75 0 0 0 0 1.500h3.500a.75.75 0 0 0 0-1.500h-3.500Z",
    trash: "M6.5 1.5h3a1 1 0 0 1 1 1V3H13a.75.75 0 0 1 0 1.5h-.3l-.55 8.2a1.5 1.5 0 0 1-1.5 1.400H5.350a1.5 1.5 0 0 1-1.500-1.400L3.300 4.500H3A.75.75 0 0 1 3 3h2.500v-.5a1 1 0 0 1 1-1Z",
    link: "M6.5 4.5a.75.75 0 0 1 0 1.5H5a2 2 0 1 0 0 4h1.5a.75.75 0 0 1 0 1.5H5a3.5 3.5 0 1 1 0-7h1.5Zm3 0H11a3.5 3.5 0 1 1 0 7H9.5a.75.75 0 0 1 0-1.5H11a2 2 0 1 0 0-4H9.5a.75.75 0 0 1 0-1.5ZM5.250 8A.75.75 0 0 1 6 7.250h4a.75.75 0 0 1 0 1.500H6A.75.75 0 0 1 5.250 8Z",
    mail: "M1.5 4.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v.3L8 8.600 1.500 4.800v-.3Zm0 2.050V11.500a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V6.550L8.380 10.100a.75.75 0 0 1-.76 0L1.500 6.550Z",
    invite: "M7 2a2.750 2.750 0 1 1 0 5.500A2.750 2.750 0 0 1 7 2ZM2 12.500C2 10.500 4.200 9 7 9c1 0 1.900.2 2.700.5v1.250a1.750 1.750 0 0 0 .8 3.250H3a1 1 0 0 1-1-1v-.5Zm10.250-3.500a.75.75 0 0 1 .75.75v1h1a.75.75 0 0 1 0 1.500h-1v1a.75.75 0 0 1-1.500 0v-1h-1a.75.75 0 0 1 0-1.500h1v-1a.75.75 0 0 1 .75-.75Z",
    dots: "M3.250 6.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm4.750 0a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm4.750 0a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Z",
    right: "M6.280 3.220a.75.75 0 0 0-1.060 1.060L8.940 8l-3.720 3.720a.75.75 0 1 0 1.060 1.060l4.250-4.250a.75.75 0 0 0 0-1.060L6.280 3.220Z",
};
function Icon({ name, className }) {
    return (<svg class={className} viewBox="0 0 16 16" aria-hidden="true">
      <path fillRule="evenodd" d={icons[name]}/>
    </svg>);
}
/* One menu, and any menus nested inside it. */
function Menu({ label, items, id, onDone }) {
    const openSub = signal(null);
    const keys = (event, index) => {
        const list = Array.from(event.currentTarget.closest(".dh-drop-menu").children)
            .map((child) => (child.matches(".dh-drop-sub") ? child.firstElementChild : child))
            .filter((child) => child.matches('[role="menuitem"]'));
        const at = list.indexOf(event.currentTarget);
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            event.stopPropagation();
            list[(at + (event.key === "ArrowDown" ? 1 : -1) + list.length) % list.length].focus();
        }
        if (event.key === "ArrowRight" && items[index].items) {
            event.stopPropagation();
            openSub.set(index);
            event.currentTarget.nextElementSibling.querySelector('[role="menuitem"]').focus();
        }
    };
    return (<div class="dh-drop-menu" id={id} role="menu" aria-label={label}>
      {items.map((item, index) => {
            if (item === "divider")
                return <hr key={index}/>;
            if (item.items) {
                return (<div class="dh-drop-sub" key={index} onPointerEnter={(event) => event.pointerType === "mouse" && openSub.set(index)} onPointerLeave={(event) => event.pointerType === "mouse" && openSub.set(null)} onKeyDown={(event) => {
                        if (event.key !== "ArrowLeft" || event.target === event.currentTarget.firstElementChild)
                            return;
                        event.stopPropagation();
                        openSub.set(null);
                        event.currentTarget.firstElementChild.focus();
                    }}>
              <button type="button" role="menuitem" tabindex={-1} aria-haspopup="menu" aria-expanded={openSub() === index} onClick={() => openSub.set(openSub() === index ? null : index)} onKeyDown={(event) => keys(event, index)}>
                <Icon name={item.icon}/>
                <span>{item.label}</span>
                <Icon name="right" class="dh-drop-arrow"/>
              </button>
              <Menu label={item.label} items={item.items} onDone={onDone}/>
            </div>);
            }
            return (<button type="button" role="menuitem" tabindex={-1} key={index} data-kind={item.danger ? "danger" : undefined} onKeyDown={(event) => keys(event, index)} onClick={() => {
                    if (item.onSelect)
                        item.onSelect();
                    onDone();
                }}>
            <Icon name={item.icon}/>
            <span>{item.label}</span>
            {item.shortcut && <kbd>{item.shortcut}</kbd>}
          </button>);
        })}
    </div>);
}
/* A "more" button that opens a menu of actions. The label is read out, not shown.

   <DropdownMenu label="Project options" items={[{ label: "Rename", icon: "edit", shortcut: "R", onSelect: rename }, "divider", { label: "Delete", icon: "trash", danger: true }]} /> */
export function DropdownMenu({ label, items, defaultOpen = false }) {
    const id = useStableId();
    const drop = { current: null };
    const open = signal(defaultOpen);
    onMount(() => {
        const away = (event) => {
            if (!drop.current.contains(event.target))
                open.set(false);
        };
        document.addEventListener("pointerdown", away);
        return () => document.removeEventListener("pointerdown", away);
    });
    const close = () => {
        open.set(false);
        drop.current.querySelector(".dh-drop-trigger").focus();
    };
    return (<div class="dh-drop" ref={drop} onKeyDown={(event) => {
            if (event.key === "Escape")
                close();
        }}>
      <button type="button" class="dh-drop-trigger" aria-label={label} aria-haspopup="menu" aria-expanded={open()} aria-controls={id} onClick={() => open.set(!open())} onKeyDown={(event) => {
            if (event.key !== "ArrowDown")
                return;
            event.preventDefault();
            open.set(true);
            drop.current.querySelector('[role="menuitem"]').focus();
        }}>
        <Icon name="dots"/>
      </button>
      {/* The key closes any nested menu when the menu itself closes. */}
      <Menu key={open() ? "open" : "closed"} id={id} label={label} items={items} onDone={close}/>
    </div>);
}
export function Example() {
    return (<div class="dh-drop-demo">
      <div class="dh-drop-card">
        <header>
          <i aria-hidden="true">W</i>
          <p>
            <b>Website redesign</b>
            <span>example.com</span>
          </p>
            <DropdownMenu label="Project options" defaultOpen items={[
            { label: "Rename", icon: "edit", shortcut: "R" },
            { label: "Duplicate", icon: "copy", shortcut: "⌘D" },
            {
                label: "Share",
                icon: "share",
                items: [
                    { label: "Copy link", icon: "link" },
                    { label: "Send by email", icon: "mail" },
                    { label: "Invite people", icon: "invite" },
                ],
            },
            "divider",
            { label: "Archive", icon: "archive", shortcut: "E" },
            "divider",
            { label: "Delete", icon: "trash", shortcut: "⌫", danger: true },
        ]}/>
        </header>
        <dl>
          <div>
            <dt>Status</dt>
            <dd>
              <em>Live</em>
            </dd>
          </div>
          <div>
            <dt>Owner</dt>
            <dd>Maya Okafor</dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>2 hours ago</dd>
          </div>
        </dl>
      </div>
    </div>);
}
