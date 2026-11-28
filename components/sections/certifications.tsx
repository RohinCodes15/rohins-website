"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import type { Certification } from "@/lib/types";

/** Issuer accents for the card rule and wordmark. Issuer names are set in type: no logos or badge artwork. */
const ISSUER_ACCENT: Record<string, string> = {
  IBM: "light-dark(#0f62fe, #4589ff)",
  Cisco: "light-dark(#005073, #049fd9)",
  Anthropic: "light-dark(#a8502f, #d97757)",
};
const CYCLE_MS = 4500;
/** Cards drawn behind the front one; the rest wait out of sight. */
const VISIBLE = 4;

const month = (iso: string) => new Date(`${iso}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Certifications as a stack of cards that swap front to back, after React Bits' Card Swap
 * (reactbits.dev/components/card-swap). Written for this site rather than installed: the registry item needs two
 * @hugeicons packages. The cards are an ordered list in DOM order, so screen readers and the no-JavaScript view get
 * every credential; the stack is CSS transforms on that list (`.cert-*` in globals.css), and reduced motion shows the
 * plain list. Auto-cycling pauses on hover, on focus within, when off screen, and with the Pause button; only manual
 * steps are announced.
 */
export function Certifications({ entries }: { entries: readonly Certification[] }) {
  const [front, setFront] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);
  const [spoken, setSpoken] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const count = entries.length;

  const step = (by: number) => {
    const next = (front + by + count) % count;
    setFront(next);
    const entry = entries[next];
    if (entry) setSpoken(`Certification ${next + 1} of ${count}: ${entry.name}, ${entry.issuer}`);
  };

  useEffect(() => {
    const node = stage.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: 0.4 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || held || !visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => setFront((current) => (current + 1) % count), CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [playing, held, visible, count]);

  return (
    <Container>
      <div
        ref={stage}
        className="cert-swap grid-figure"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false); }}
      >
        <ol className="cert-stack" aria-label="Certifications">
          {entries.map(({ name, issuer, issued, verifyUrl }, index) => {
            const position = (index - front + count) % count;
            return (
              <li
                key={`${issuer}-${name}`}
                className="cert-card"
                data-front={position === 0 ? "" : undefined}
                style={{ "--pos": Math.min(position, VISIBLE), "--accent": ISSUER_ACCENT[issuer] ?? "var(--signal)", zIndex: count - position } as CSSProperties}
              >
                <p className="cert-issuer">{issuer}</p>
                <h3 className="cert-name">{name}</h3>
                <p className="cert-meta">
                  <time dateTime={issued}>{month(issued)}</time>
                  {verifyUrl && <> · <Link href={verifyUrl} external>Verify</Link></>}
                </p>
              </li>
            );
          })}
        </ol>
        <div className="cert-controls">
          <button type="button" className="screen-control" onClick={() => step(-1)} aria-label="Previous certification">‹</button>
          <p className="min-w-[4.5rem] text-center font-mono text-meta tabular-nums" aria-hidden="true">{pad(front + 1)} / {pad(count)}</p>
          <button type="button" className="screen-control" onClick={() => step(1)} aria-label="Next certification">›</button>
          <button type="button" className="cert-play" onClick={() => setPlaying((value) => !value)}>
            {playing ? "Pause" : "Play"}
          </button>
          <p aria-live="polite" className="sr-only">{spoken}</p>
        </div>
      </div>
    </Container>
  );
}
