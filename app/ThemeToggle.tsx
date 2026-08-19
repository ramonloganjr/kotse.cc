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

  useEffect(() => {
    const savedTheme = loadThemePreference() ?? "light";
    document.documentElement.dataset.theme = savedTheme;
    const frame = window.requestAnimationFrame(() => setTheme(savedTheme));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    const nextTheme: Theme = theme === "light" ? "dark" : "light";
    const button = buttonRef.current;
    const transitionDocument = document as Document & {
      startViewTransition?: (update: () => void) => { readonly ready: Promise<void> };
    };
    const update = () => {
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
