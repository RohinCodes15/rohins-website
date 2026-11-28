"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { FullSizeDialog, type FullSizeImage } from "@/components/editorial/full-size";
import { cn } from "@/lib/utils";

type Screen = { src: string; width: number; height: number; alt: string };

/** Pixel columns across the stage; rows follow the stage's aspect ratio. */
const COLUMNS = 20;
/** Blocks cover the old screen over this long, the screen swaps underneath, then they clear over the same span. */
const PHASE_MS = 240;
const BLOCK_MS = 90;

/** A fixed shuffle (no Math.random), so server and client agree and every run staggers the same way. */
function staggerOrder(count: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  let seed = 7;
  for (let i = count - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * One real screen at a time with previous and next controls, a counter and the screen's description. Changing screen
 * runs a pixel transition after React Bits' Pixel Transition (reactbits.dev/animations/pixel-transition): blocks in the
 * project's accent cover the stage in a fixed stagger, the next screen is swapped in underneath, and the blocks clear.
 * No React Bits code is used (its component is a two-state hover swap). The stage keeps the tallest screen's
 * proportions, so changing screens never shifts the page, and each screen shows whole. Clicks during a transition
 * retarget it instead of queueing more. Reduced motion swaps instantly. Arrow keys work while the viewer has focus.
 */
export function ScreenViewer({ screens, label, accent }: { screens: readonly Screen[]; label: string; accent?: string }) {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState<FullSizeImage | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pending = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const ratio = Math.min(...screens.map(({ width, height }) => width / height));
  const rows = Math.max(4, Math.round(COLUMNS / ratio));
  const order = staggerOrder(COLUMNS * rows);
  const spread = PHASE_MS - BLOCK_MS;

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  // The screen on the stage, read by timers that outlive the render they were created in.
  const shown = useRef(0);

  const transition = (node: HTMLDivElement) => {
    node.dataset.phase = "cover";
    timers.current.push(window.setTimeout(() => {
      const target = pending.current ?? shown.current;
      shown.current = target;
      setIndex(target);
      node.dataset.phase = "reveal";
      timers.current.push(window.setTimeout(() => {
        delete node.dataset.phase;
        // A click that landed during the reveal moved the target on: carry on to it rather than drop it.
        if (pending.current !== null && pending.current !== shown.current) transition(node);
        else pending.current = null;
      }, PHASE_MS));
    }, PHASE_MS));
  };

  const go = (step: number) => {
    const node = stage.current;
    const next = (((pending.current ?? shown.current) + step) % screens.length + screens.length) % screens.length;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = next;
      setIndex(next);
      return;
    }
    const running = pending.current !== null;
    pending.current = next;
    if (!running) transition(node); // Otherwise the running transition reveals the latest target.
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Keys pressed in the open full-size dialog (rendered inside this group) scroll the image, not the carousel.
    if (full || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
    event.preventDefault();
    go(event.key === "ArrowRight" ? 1 : -1);
  };
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="screen-viewer"
      // Phone screens leave most of the column free, so their description and controls sit beside them (globals.css).
      data-portrait={ratio < 1 ? "" : undefined}
      style={{ "--accent": accent ?? "var(--signal)", "--phase-ms": `${BLOCK_MS}ms`, "--ratio": ratio } as CSSProperties}
    >
      <div ref={stage} className="screen-stage">
        {screens.map((screen, i) => (
          <Image
            key={screen.src}
            src={screen.src}
            width={screen.width}
            height={screen.height}
            alt={i === index ? screen.alt : ""}
            aria-hidden={i !== index}
            sizes="(min-width: 64rem) 56rem, 100vw"
            quality={90}
            className={cn("screen-shot", i === index && "is-current")}
          />
        ))}
        <div aria-hidden="true" className="screen-pixels" style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
          {order.map((rank, i) => <span key={i} style={{ "--d": `${Math.round((rank / order.length) * spread)}ms` } as CSSProperties} />)}
        </div>
      </div>
      {/* Wraps on phones, where the controls would leave the caption a few words wide. */}
      <div className="screen-info mt-3 flex flex-wrap items-start gap-x-4 gap-y-3">
        <p className="min-w-[min(100%,16rem)] flex-1 text-small text-text-2">{screens[index].alt}</p>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => go(-1)} aria-label="Previous screen" className="screen-control">‹</button>
          <p aria-live="polite" className="min-w-[4.5rem] text-center font-mono text-meta tabular-nums">
            <span className="sr-only">Screen </span>{pad(index + 1)} / {pad(screens.length)}
          </p>
          <button type="button" onClick={() => go(1)} aria-label="Next screen" className="screen-control">›</button>
          <button type="button" onClick={() => setFull(screens[index])} className="screen-control screen-full">Full size</button>
        </div>
      </div>
      <FullSizeDialog image={full} onClose={() => setFull(null)} />
    </div>
  );
}
