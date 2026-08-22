"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * Reference-counted scroll lock. A plain save/restore of `body.overflow` unlocks the page as
 * soon as the *first* of two overlapping dialogs closes, so the count is tracked centrally.
 */
let scrollLockCount = 0;
let scrollLockPrevious = "";

function lockBodyScroll(): () => void {
  if (scrollLockCount === 0) {
    scrollLockPrevious = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  scrollLockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLockCount -= 1;
    if (scrollLockCount === 0) document.body.style.overflow = scrollLockPrevious;
  };
}

const FOCUSABLE =
  "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

/**
 * Applies the ARIA modal dialog pattern to a container: initial focus, contained Tab
 * navigation, Escape to close, and focus restored to whatever opened the dialog.
 *
 * Every `aria-modal` surface in the app uses this so keyboard and screen-reader users never
 * land on controls hidden behind the scrim.
 */
export function useModalDialog<T extends HTMLElement>(
  open: boolean,
  onClose: () => void,
  containerRef: RefObject<T | null>,
  initialFocusRef?: RefObject<HTMLElement | null>,
): void {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    // Safari does not focus a button when it is clicked, so there may be no opener to return
    // to. Restoring focus to <body> would strand a keyboard user at the top of the document,
    // so only a real control is remembered.
    const active = document.activeElement;
    const opener = active instanceof HTMLElement && active !== document.body ? active : null;
    const focusTarget = initialFocusRef?.current
      ?? containerRef.current?.querySelector<HTMLElement>(FOCUSABLE)
      ?? containerRef.current;
    focusTarget?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const container = containerRef.current;
      if (!container) return;
      const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter((element) => element.offsetParent !== null || element === document.activeElement);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (!container.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    const releaseScrollLock = lockBodyScroll();
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      releaseScrollLock();
      opener?.focus();
    };
  }, [containerRef, initialFocusRef, open]);
}

/**
 * Makes a `<details>` popover behave like a menu: closes on outside pointer, on Escape, and
 * whenever a control inside it is chosen. Returns props for the element plus a `close` action.
 */
export function useDetailsMenu(ref: RefObject<HTMLDetailsElement | null>): () => void {
  const close = useCallback(() => {
    const element = ref.current;
    if (element?.open) {
      element.open = false;
      element.querySelector("summary")?.focus();
    }
  }, [ref]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const handlePointer = (event: Event) => {
      if (element.open && !element.contains(event.target as Node)) element.open = false;
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && element.open) {
        event.stopPropagation();
        close();
      }
    };
    document.addEventListener("pointerdown", handlePointer, true);
    element.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer, true);
      element.removeEventListener("keydown", handleKey);
    };
  }, [close, ref]);

  return close;
}

/**
 * Focuses the activated control before running its handler.
 *
 * Safari does not focus a `<button>` when it is clicked, so `document.activeElement` stays on
 * `<body>` and a dialog opened by the mouse has no opener to restore focus to on close.
 */
export function activateWithFocus<E extends { currentTarget: HTMLElement }>(
  handler: () => void,
): (event: E) => void {
  return (event) => {
    event.currentTarget.focus();
    handler();
  };
}

/**
 * Debounces a rapidly changing value so expensive derived work runs once the user pauses.
 *
 * `value` must keep a stable identity while it is logically unchanged, because it is an effect
 * dependency. Passing a freshly allocated object every render makes each settle trigger the
 * next one, which is an unbreakable render loop rather than a debounce.
 */
export function useDebounced<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    if (Object.is(value, settled)) return;
    const timer = window.setTimeout(() => setSettled(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, settled, value]);
  return settled;
}
