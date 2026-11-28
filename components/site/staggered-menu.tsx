"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import GradualBlur from "@/components/reactbits/gradual-blur";
import { Link } from "@/components/ui/link";
import { TextRoll } from "@/components/ui/text-roll";
import { site } from "@/content/site";

type StaggeredMenuProps = {
  sections: readonly { id: string; label: string }[];
  current?: string;
  onSelect: (id: string) => void;
};

const DESKTOP = "(min-width: 64rem)";
const subscribe = () => () => {};

/** The portal's host sits right after the skip link, so the Menu button comes second in the tab order, not last. */
function menuHost(): HTMLElement {
  const existing = document.getElementById("menu-host");
  if (existing) return existing;
  const host = document.createElement("div");
  host.id = "menu-host";
  const skip = document.querySelector('body > a[href="#main"]');
  if (skip) skip.after(host);
  else document.body.prepend(host);
  return host;
}

/**
 * Mobile and tablet navigation, after React Bits' Staggered Menu (reactbits.dev/components/staggered-menu). Written
 * for this site rather than installed: the registry item needs gsap, a second animation engine beside Motion; here
 * the sequence is CSS transitions (`.menu-*` in globals.css). A crimson then a blue layer sweep in, the panel
 * follows, and the links rise in turn; closing runs it back. The dialog traps focus, closes on Escape, on choosing a
 * destination, and when the viewport grows to the desktop sidebar, locks page scroll while open, and returns focus to
 * the Menu button. Reduced motion opens and closes at once. Gradual Blur softens the list's scrolling edges.
 */
export function StaggeredMenu({ sections, current, onSelect }: StaggeredMenuProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const restoreFocus = useRef(true);
  // Rendered into a host near the top of <body> on the client: inside the page grid, a parent stacking context would keep the fixed bar and
  // the overlay under later sections. Without JavaScript nothing renders here and the inline section list shows instead.
  const client = useSyncExternalStore(subscribe, () => true, () => false);

  useEffect(() => {
    if (!open) {
      // Back to the Menu button when dismissed; after choosing a section, focus stays with the page it scrolled to.
      if (wasOpen.current && restoreFocus.current) button.current?.focus({ preventScroll: true });
      wasOpen.current = false;
      return undefined;
    }
    wasOpen.current = true;
    restoreFocus.current = true;
    // Pin the page where it is: overflow: hidden on the root reset the scroll position to the top in Chromium, so the
    // body is fixed at its current offset instead and put back exactly on close. The section tracker pauses meanwhile.
    const root = document.documentElement;
    const { body } = document;
    const offset = window.scrollY;
    const previous = { position: body.style.position, top: body.style.top, width: body.style.width };
    root.dataset.menuOpen = "";
    Object.assign(body.style, { position: "fixed", top: `${-offset}px`, width: "100%" });
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    const desktop = window.matchMedia(DESKTOP);
    const onDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", onDesktop);
    return () => {
      Object.assign(body.style, previous);
      delete root.dataset.menuOpen;
      window.scrollTo({ top: offset, behavior: "instant" });
      desktop.removeEventListener("change", onDesktop);
    };
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key !== "Tab" || !panel.current) return;
    const focusable = [...panel.current.querySelectorAll<HTMLElement>("a[href], button")];
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  // The page is scroll-locked while the menu is open, so scroll to the section only once closing has released it.
  const choose = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    restoreFocus.current = false;
    onSelect(id);
    setOpen(false);
    window.setTimeout(() => {
      history.pushState(null, "", `#${id}`);
      // Instant: the menu's closing is the transition, and a long smooth scroll here stopped short of far sections.
      document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    });
  };

  if (!client) return null;
  return createPortal(
    <div className="lg:hidden">
      {/* Fixed so the menu is reachable from anywhere on the page; the blur strip softens content scrolling under it. */}
      <div className="menu-bar">
        <GradualBlur position="top" target="parent" height="100%" strength={1.5} zIndex={0} />
        <button ref={button} type="button" aria-expanded={open} aria-controls="staggered-menu" onClick={() => setOpen(true)} className="menu-toggle menu-open">
          <span aria-hidden="true" className="menu-glyph" />
          <TextRoll text="Menu" />
        </button>
      </div>
      <div id="staggered-menu" className="menu-root" data-open={open ? "" : undefined} inert={!open} onKeyDown={onKeyDown}>
        <span aria-hidden="true" className="menu-layer menu-layer-crimson" />
        <span aria-hidden="true" className="menu-layer menu-layer-blue" />
        <div ref={panel} role="dialog" aria-modal="true" aria-label="Site menu" className="menu-panel">
          <button type="button" onClick={() => setOpen(false)} className="menu-toggle menu-close">
            <span aria-hidden="true" className="menu-glyph" data-close="" />
            <TextRoll text="Close" />
          </button>
          <div className="menu-viewport">
            <nav aria-label="Sections in the menu" className="menu-scroll">
              <ol className="menu-list">
                {sections.map(({ id, label }, index) => (
                  <li key={id} className="menu-item" style={{ "--i": index } as CSSProperties}>
                    <a href={`#${id}`} onClick={(event) => choose(event, id)} aria-current={current === id ? "location" : undefined} className="menu-link">
                      <span aria-hidden="true" className="menu-index">{String(index + 1).padStart(2, "0")}</span>
                      <TextRoll text={label} />
                    </a>
                  </li>
                ))}
              </ol>
              <ul className="menu-social menu-item" style={{ "--i": sections.length } as CSSProperties}>
                {site.email && <li><Link href={`mailto:${site.email}`} roll>Email</Link></li>}
                {site.links.map(({ label, href }) => <li key={href}><Link href={href} external roll>{label}</Link></li>)}
              </ul>
            </nav>
            <GradualBlur position="bottom" target="parent" height="4rem" strength={1.5} zIndex={2} />
          </div>
        </div>
      </div>
    </div>,
    menuHost(),
  );
}
