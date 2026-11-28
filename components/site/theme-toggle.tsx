"use client";

import { useSyncExternalStore } from "react";
import { parseTheme, THEME_STORAGE_KEY, THEMES, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const LABELS: Record<Theme, string> = { system: "System", light: "Light", dark: "Dark" };

// The selected look comes from <html data-theme>, which the head script sets before paint, so the
// control is already correct before hydration. React owns `checked` for assistive technology.
const SELECTED: Record<Theme, string> = {
  system: "in-data-[theme=system]:text-text in-data-[theme=system]:decoration-probe",
  light: "in-data-[theme=light]:text-text in-data-[theme=light]:decoration-probe",
  dark: "in-data-[theme=dark]:text-text in-data-[theme=dark]:decoration-probe",
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  // Another tab changed the theme (key null means storage was cleared).
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
    document.documentElement.dataset.theme = parseTheme(event.newValue);
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = (): Theme => parseTheme(document.documentElement.dataset.theme);
// Unknown on the server: render no radio as checked so hydration matches.
const getServerSnapshot = (): null => null;

const REVEAL_DURATION_MS = 700;
const REVEAL_EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

/** Point the reveal grows from, in viewport pixels. */
export interface RevealOrigin {
  readonly x: number;
  readonly y: number;
}

function resolvesDark(theme: Theme): boolean {
  return theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    if (theme === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage blocked: the choice still applies to this page view, it just won't persist.
  }
  for (const listener of listeners) listener();
}

/**
 * Shared by the toggle and the command palette, so both stay in step. When the visible colours change, the new
 * theme spreads as a circle from `origin` (default: viewport centre). Reduced motion, or a browser without view
 * transitions, switches instantly.
 */
export function setTheme(theme: Theme, origin?: RevealOrigin): void {
  const root = document.documentElement;
  const colorsChange = resolvesDark(parseTheme(root.dataset.theme)) !== resolvesDark(theme);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!colorsChange || reducedMotion || typeof document.startViewTransition !== "function") {
    applyTheme(theme);
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  // Read by app/globals.css: the whole page is captured as one image, so nothing escapes the circle.
  root.dataset.themeSwitch = "";
  const transition = document.startViewTransition(() => applyTheme(theme));
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: REVEAL_DURATION_MS, easing: REVEAL_EASING, pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {
      // Transition skipped (for example, the tab was hidden): the theme is already applied, only the reveal is lost.
    });
  transition.finished.finally(() => {
    delete root.dataset.themeSwitch;
  });
}

function labelCentre(input: HTMLInputElement): RevealOrigin | undefined {
  const rect = input.closest("label")?.getBoundingClientRect();
  return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined;
}

export function ThemeToggle({ className }: { className?: string }) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    // Hidden, but still holding its space, until the head script runs: without JavaScript it can't work.
    <fieldset className={cn("invisible font-mono text-meta in-data-theme:visible", className)}>
      <legend className="float-left me-3 inline-flex min-h-6 items-center text-text-2">Theme</legend>
      <div className="flex flex-wrap gap-1">
        {THEMES.map((theme) => (
          <label
            key={theme}
            className={cn(
              "inline-flex min-h-6 cursor-pointer items-center px-1 text-text-2 underline decoration-transparent decoration-2 underline-offset-4 hover:text-text",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal",
              SELECTED[theme],
            )}
          >
            <input
              type="radio"
              name="theme"
              value={theme}
              checked={current === theme}
              onChange={(event) => setTheme(theme, labelCentre(event.currentTarget))}
              className="sr-only"
            />
            {LABELS[theme]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
