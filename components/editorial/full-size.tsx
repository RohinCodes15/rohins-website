"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type FullSizeImage = { src: string; width: number; height: number; alt: string; caption?: string };

/**
 * A screenshot at full resolution in a native modal dialog: Escape closes it, focus stays inside while open and
 * returns to the control that opened it, and the page behind is inert. "Fit" shows the whole screen; "Actual size"
 * shows it one image pixel per device pixel and scrolls (pinch zoom works on touch screens either way). The original
 * file is requested only when the dialog opens. No animation, so reduced motion needs nothing extra.
 */
export function FullSizeDialog({ image, onClose }: { image: FullSizeImage | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [actual, setActual] = useState(false);
  const [dpr, setDpr] = useState(1);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (image && !node.open) {
      setActual(false);
      setDpr(window.devicePixelRatio || 1);
      node.showModal();
      // React's autoFocus runs before showModal, while the dialog is still closed, so focus the close button here.
      close.current?.focus();
    } else if (!image && node.open) node.close();
  }, [image]);

  return (
    <dialog
      ref={dialog}
      aria-label={image ? `Full size: ${image.alt}` : "Full size screenshot"}
      className="fullsize-dialog"
      onClose={onClose}
      // A click on the dimmed area around the image (the dialog itself, not its content) closes it.
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    >
      {image && (
        <div className="fullsize-frame">
          <div className="fullsize-bar">
            <button type="button" className="fullsize-button" aria-pressed={actual} onClick={() => setActual((value) => !value)}>
              Actual size
            </button>
            <button ref={close} type="button" className="fullsize-button" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <div className="fullsize-scroll" data-actual={actual ? "" : undefined}>
            {/* The original file, not an optimised variant: this view exists to show every pixel. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.src}
              width={image.width}
              height={image.height}
              alt={image.alt}
              decoding="async"
              onClick={() => setActual((value) => !value)}
              style={actual ? { inlineSize: `${image.width / dpr}px`, maxInlineSize: "none", maxBlockSize: "none" } : undefined}
            />
          </div>
          <p className="fullsize-caption text-small text-text-2">{image.caption ?? image.alt}</p>
        </div>
      )}
    </dialog>
  );
}

/** Wraps a rendered image so a click or Enter opens it full size. The image inside keeps its own alt text. */
export function FullSizeTrigger({ image, children, className }: { image: FullSizeImage; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState<FullSizeImage | null>(null);
  return (
    <>
      <button type="button" className={`fullsize-trigger ${className ?? ""}`} onClick={() => setOpen(image)}>
        {children}
        <span className="fullsize-hint">View full size</span>
      </button>
      <FullSizeDialog image={open} onClose={() => setOpen(null)} />
    </>
  );
}
