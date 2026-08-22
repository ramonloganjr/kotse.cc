"use client";

import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { reportClientError } from "@/lib/infrastructure/observability";
import { loadThemePreference, saveThemePreference } from "@/lib/infrastructure/storage";

type Theme = "light" | "dark";

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  saveThemePreference(theme);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Storage can be blocked, in which case the saved preference reads back as absent. Remember
  // the choice in memory too, so a later OS change never overrides what the visitor picked.
  const chosenExplicitly = useRef(false);

  useEffect(() => {
    // The bootstrap script in the document head has already applied a theme. Adopt whatever it
    // resolved so the icon matches the page, and fall back to the OS preference if it did not run.
    const applied = document.documentElement.dataset.theme;
    const savedTheme: Theme = applied === "light" || applied === "dark"
      ? applied
      : loadThemePreference()
        ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.dataset.theme = savedTheme;
    const frame = window.requestAnimationFrame(() => setTheme(savedTheme));

    // Follow the OS while the visitor has not made an explicit choice of their own.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = (event: MediaQueryListEvent) => {
      if (chosenExplicitly.current || loadThemePreference() !== null) return;
      const next: Theme = event.matches ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    media.addEventListener("change", handleSystemChange);
    return () => {
      window.cancelAnimationFrame(frame);
      media.removeEventListener("change", handleSystemChange);
    };
  }, []);

  const toggleTheme = () => {
    const nextTheme: Theme = theme === "light" ? "dark" : "light";
    const button = buttonRef.current;
    const transitionDocument = document as Document & {
      startViewTransition?: (update: () => void) => { readonly ready: Promise<void> };
    };
    const update = () => {
      chosenExplicitly.current = true;
      setTheme(nextTheme);
      applyTheme(nextTheme);
    };

    if (
      !button ||
      !transitionDocument.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      update();
      return;
    }

    const bounds = button.getBoundingClientRect();
    const originX = bounds.left + bounds.width / 2;
    const originY = bounds.top + bounds.height / 2;
    const radius = Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY),
    );
    const transition = transitionDocument.startViewTransition(() => flushSync(update));

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0 at ${originX}px ${originY}px)`,
            `circle(${radius}px at ${originX}px ${originY}px)`,
          ],
        },
        {
          duration: 600,
          easing: "cubic-bezier(.2, 0, 0, 1)",
          fill: "both",
          pseudoElement: "::view-transition-new(root)",
        } as KeyframeAnimationOptions,
      );
    }).catch((error: unknown) => reportClientError("theme-transition", error));
  };

  return (
    <button
      ref={buttonRef}
      className="icon-button"
      type="button"
      onClick={toggleTheme}
      aria-pressed={theme === "dark"}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
    >
      <HugeiconsIcon
        className="app-icon"
        icon={theme === "light" ? Moon02Icon : Sun03Icon}
        size={20}
        strokeWidth={1.8}
        aria-hidden="true"
        focusable="false"
      />
    </button>
  );
}
