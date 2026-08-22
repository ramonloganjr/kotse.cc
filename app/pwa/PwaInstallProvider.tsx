"use client";

import {
  Cancel01Icon,
  Download02Icon,
  LaptopIcon,
  Refresh01Icon,
  Share05Icon,
  SmartPhone02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { reportClientError } from "@/lib/infrastructure/observability";
import { activateWithFocus } from "../hooks";
import {
  PWA_INSTALL_DISMISSAL_KEY,
  PWA_INSTALL_SESSION_DISMISSAL_KEY,
  PWA_MEANINGFUL_INTERACTION_EVENT,
  detectPwaEnvironment,
  getInstallPresentationCopy,
  isInstallDismissalCoolingDown,
  nextInstallDismissal,
  parseInstallDismissal,
  type InstallPresentationCopy,
  type PwaEnvironment,
} from "@/lib/infrastructure/pwa-install";

interface BeforeInstallPromptEvent extends Event {
  readonly userChoice: Promise<{ readonly outcome: "accepted" | "dismissed"; readonly platform: string }>;
  prompt(): Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
  readonly standalone?: boolean;
}

interface PwaInstallContextValue {
  readonly environment: PwaEnvironment | null;
  readonly copy: InstallPresentationCopy | null;
  readonly installed: boolean;
  readonly manualAvailable: boolean;
  readonly automaticOfferVisible: boolean;
  readonly instructionsOpen: boolean;
  readonly updateAvailable: boolean;
  readonly requestInstall: () => Promise<void>;
  readonly dismissOffer: () => void;
  readonly closeInstructions: () => void;
  readonly applyUpdate: () => void;
  readonly dismissUpdate: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);
const ENGAGEMENT_IDLE_DELAY_MS = 2_500;

function readEnvironment(): PwaEnvironment {
  const navigatorWithStandalone = navigator as NavigatorWithStandalone;
  return detectPwaEnvironment({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: navigatorWithStandalone.standalone,
    isSecureContext: window.isSecureContext,
    displayModeStandalone: window.matchMedia("(display-mode: standalone)").matches,
  });
}

function readAutomaticSuppression(): boolean {
  try {
    if (sessionStorage.getItem(PWA_INSTALL_SESSION_DISMISSAL_KEY) === "1") return true;
    return isInstallDismissalCoolingDown(
      parseInstallDismissal(localStorage.getItem(PWA_INSTALL_DISMISSAL_KEY)),
    );
  } catch {
    return true;
  }
}

function persistDismissal(): void {
  try {
    const current = parseInstallDismissal(localStorage.getItem(PWA_INSTALL_DISMISSAL_KEY));
    localStorage.setItem(PWA_INSTALL_DISMISSAL_KEY, JSON.stringify(nextInstallDismissal(current)));
    sessionStorage.setItem(PWA_INSTALL_SESSION_DISMISSAL_KEY, "1");
  } catch {
    // Storage can be blocked by browser privacy settings. In-memory suppression still applies.
  }
}

function clearDismissal(): void {
  try {
    localStorage.removeItem(PWA_INSTALL_DISMISSAL_KEY);
    sessionStorage.removeItem(PWA_INSTALL_SESSION_DISMISSAL_KEY);
  } catch {
    // Installation state is still tracked in memory and through display mode.
  }
}

export function PwaInstallProvider({ children }: { readonly children: ReactNode }) {
  const [environment, setEnvironment] = useState<PwaEnvironment | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [automaticSuppressed, setAutomaticSuppressed] = useState(true);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const engagementTimerRef = useRef<number | null>(null);
  const instructionsTriggerRef = useRef<HTMLElement | null>(null);
  const reloadForUpdateRef = useRef(false);

  const markInstalled = useCallback(() => {
    setInstalled(true);
    setDeferredPrompt(null);
    setInstructionsOpen(false);
    setEngaged(false);
    clearDismissal();
  }, []);

  useEffect(() => {
    const currentEnvironment = readEnvironment();
    const initializationFrame = window.requestAnimationFrame(() => {
      setEnvironment(currentEnvironment);
      setInstalled(currentEnvironment.isStandalone);
      setAutomaticSuppressed(readAutomaticSuppression());
    });

    const displayMode = window.matchMedia("(display-mode: standalone)");
    const handleDisplayMode = () => {
      if (displayMode.matches) markInstalled();
    };
    const handleBeforeInstallPrompt = (event: Event) => {
      if (readEnvironment().isStandalone) return;
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleMeaningfulInteraction = () => {
      if (engagementTimerRef.current !== null) window.clearTimeout(engagementTimerRef.current);
      engagementTimerRef.current = window.setTimeout(() => setEngaged(true), ENGAGEMENT_IDLE_DELAY_MS);
    };

    displayMode.addEventListener("change", handleDisplayMode);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", markInstalled);
    window.addEventListener(PWA_MEANINGFUL_INTERACTION_EVENT, handleMeaningfulInteraction);
    document.documentElement.dataset.pwaInstall = "ready";

    return () => {
      displayMode.removeEventListener("change", handleDisplayMode);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", markInstalled);
      window.removeEventListener(PWA_MEANINGFUL_INTERACTION_EVENT, handleMeaningfulInteraction);
      delete document.documentElement.dataset.pwaInstall;
      window.cancelAnimationFrame(initializationFrame);
      if (engagementTimerRef.current !== null) window.clearTimeout(engagementTimerRef.current);
    };
  }, [markInstalled]);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    let disposed = false;

    const observeRegistration = (registration: ServiceWorkerRegistration) => {
      registrationRef.current = registration;
      if (registration.waiting && navigator.serviceWorker.controller) setUpdateAvailable(true);
      registration.addEventListener("updatefound", () => {
        const installingWorker = registration.installing;
        installingWorker?.addEventListener("statechange", () => {
          if (
            installingWorker.state === "installed" &&
            navigator.serviceWorker.controller &&
            !disposed
          ) {
            setUpdateAvailable(true);
          }
        });
      });
    };

    const register = () => {
      navigator.serviceWorker.register("/sw.js")
        .then((registration) => {
          if (disposed) return;
          observeRegistration(registration);
        })
        .catch((error: unknown) => reportClientError("service-worker", error));
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    const handleControllerChange = () => {
      if (reloadForUpdateRef.current) window.location.reload();
    };
    const checkForUpdate = () => {
      if (document.visibilityState === "visible") {
        registrationRef.current?.update().catch((error: unknown) => {
          reportClientError("service-worker-update", error);
        });
      }
    };
    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    document.addEventListener("visibilitychange", checkForUpdate);

    return () => {
      disposed = true;
      window.removeEventListener("load", register);
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      document.removeEventListener("visibilitychange", checkForUpdate);
    };
  }, []);

  const dismissOffer = useCallback(() => {
    persistDismissal();
    setAutomaticSuppressed(true);
    setEngaged(false);
    setInstructionsOpen(false);
  }, []);

  const closeInstructions = useCallback(() => {
    setInstructionsOpen(false);
    window.requestAnimationFrame(() => instructionsTriggerRef.current?.focus());
  }, []);

  const requestInstall = useCallback(async () => {
    if (installed) return;
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      setDeferredPrompt(null);
      setEngaged(false);
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") markInstalled();
        else dismissOffer();
      } catch (error: unknown) {
        reportClientError("pwa-install-prompt", error);
      }
      return;
    }
    if (environment?.fallback) {
      instructionsTriggerRef.current = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      setInstructionsOpen(true);
    }
  }, [deferredPrompt, dismissOffer, environment, installed, markInstalled]);

  const manualAvailable = Boolean(
    environment?.isSecureContext &&
    !installed &&
    (deferredPrompt || environment.fallback),
  );
  const automaticOfferVisible = manualAvailable && engaged && !automaticSuppressed && !instructionsOpen;
  const copy = useMemo(
    () => environment ? getInstallPresentationCopy(environment) : null,
    [environment],
  );

  const applyUpdate = useCallback(() => {
    const waitingWorker = registrationRef.current?.waiting;
    if (!waitingWorker) {
      registrationRef.current?.update().catch((error: unknown) => {
        reportClientError("service-worker-update", error);
      });
      return;
    }
    reloadForUpdateRef.current = true;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  }, []);

  const dismissUpdate = useCallback(() => setUpdateAvailable(false), []);

  const value = useMemo<PwaInstallContextValue>(() => ({
    environment,
    copy,
    installed,
    manualAvailable,
    automaticOfferVisible,
    instructionsOpen,
    updateAvailable,
    requestInstall,
    dismissOffer,
    closeInstructions,
    applyUpdate,
    dismissUpdate,
  }), [
    applyUpdate,
    automaticOfferVisible,
    closeInstructions,
    copy,
    dismissOffer,
    dismissUpdate,
    environment,
    installed,
    instructionsOpen,
    manualAvailable,
    requestInstall,
    updateAvailable,
  ]);

  return (
    <PwaInstallContext.Provider value={value}>
      {children}
      <InstallInstructionsDialog />
    </PwaInstallContext.Provider>
  );
}

function usePwaInstall(): PwaInstallContextValue {
  const context = useContext(PwaInstallContext);
  if (!context) throw new Error("PWA installation controls require PwaInstallProvider.");
  return context;
}

export function InstallAppButton() {
  const { installed, manualAvailable, requestInstall } = usePwaInstall();
  if (installed || !manualAvailable) return null;
  return (
    <button
      className="pwa-install-trigger"
      type="button"
      onClick={activateWithFocus(() => void requestInstall())}
      aria-label="Install Kotse app"
      title="Install Kotse app"
    >
      <HugeiconsIcon className="app-icon" icon={Download02Icon} size={18} strokeWidth={1.8} aria-hidden="true" />
      <span>Install app</span>
    </button>
  );
}

export function PwaInstallCard() {
  const {
    automaticOfferVisible,
    copy,
    dismissOffer,
    requestInstall,
  } = usePwaInstall();
  if (!automaticOfferVisible || !copy) return null;
  return (
    <aside className="pwa-install-card" aria-labelledby="pwa-install-card-title">
      <span className="pwa-install-brand" aria-hidden="true" />
      <div className="pwa-install-copy">
        <p className="overline">{copy.eyebrow}</p>
        <h2 id="pwa-install-card-title">{copy.title}</h2>
        <p>{copy.summary}</p>
      </div>
      <div className="pwa-install-actions">
        <button className="text-button" type="button" onClick={dismissOffer}>Not now</button>
        <button className="filled-button" type="button" onClick={activateWithFocus(() => void requestInstall())}>
          <HugeiconsIcon className="app-icon" icon={Download02Icon} size={18} strokeWidth={1.8} aria-hidden="true" />
          Install app
        </button>
      </div>
      <button
        className="pwa-install-dismiss"
        type="button"
        onClick={dismissOffer}
        aria-label="Dismiss install app suggestion"
      >
        <HugeiconsIcon className="app-icon" icon={Cancel01Icon} size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>
    </aside>
  );
}

export function PwaUpdateNotice() {
  const { applyUpdate, dismissUpdate, updateAvailable } = usePwaInstall();
  if (!updateAvailable) return null;
  return (
    <aside className="pwa-update-notice" aria-label="Application update available">
      <span className="pwa-update-icon" aria-hidden="true">
        <HugeiconsIcon icon={Refresh01Icon} size={20} strokeWidth={1.8} />
      </span>
      <div>
        <strong>Kotse update ready</strong>
        <p>Apply the latest app version when you are ready.</p>
      </div>
      <div className="pwa-update-actions">
        <button className="text-button" type="button" onClick={dismissUpdate}>Later</button>
        <button className="filled-button" type="button" onClick={applyUpdate}>Update now</button>
      </div>
    </aside>
  );
}

function InstallInstructionsDialog() {
  const {
    closeInstructions,
    copy,
    dismissOffer,
    environment,
    instructionsOpen,
  } = usePwaInstall();
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!instructionsOpen) return;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeInstructions();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
      ));
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeInstructions, instructionsOpen]);

  if (!instructionsOpen || !copy || !environment) return null;
  const isMobileApple = environment.platform === "ios" || environment.platform === "ipados";
  return (
    <div
      className="dialog-scrim pwa-install-scrim"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && closeInstructions()}
    >
      <section
        ref={dialogRef}
        className="pwa-install-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-dialog-title"
        aria-describedby="pwa-install-dialog-description"
      >
        <div className="dialog-header">
          <div>
            <p className="overline">INSTALLATION GUIDE</p>
            <h2 id="pwa-install-dialog-title">{copy.instructionsTitle}</h2>
          </div>
          <button
            ref={closeButtonRef}
            className="icon-button"
            type="button"
            onClick={closeInstructions}
            aria-label="Close install app instructions"
          >
            <HugeiconsIcon className="app-icon" icon={Cancel01Icon} size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
        <div className="pwa-install-dialog-intro">
          <span aria-hidden="true">
            <HugeiconsIcon
              className="app-icon"
              icon={isMobileApple ? SmartPhone02Icon : LaptopIcon}
              size={26}
              strokeWidth={1.7}
            />
          </span>
          <p id="pwa-install-dialog-description">{copy.instructionsIntro}</p>
        </div>
        <ol className="pwa-install-steps">
          {copy.steps.map((step, index) => (
            <li key={step}>
              <span>{index + 1}</span>
              <p>{step}</p>
              {isMobileApple && step.includes("Share") && (
                <HugeiconsIcon className="app-icon" icon={Share05Icon} size={19} strokeWidth={1.8} aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>
        <div className="dialog-actions">
          <button className="text-button" type="button" onClick={dismissOffer}>Not now</button>
          <button className="filled-button" type="button" onClick={closeInstructions}>Got it</button>
        </div>
      </section>
    </div>
  );
}
