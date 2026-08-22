export const PWA_MEANINGFUL_INTERACTION_EVENT = "kotse:pwa-meaningful-interaction";
export const PWA_INSTALL_DISMISSAL_KEY = "kotse:pwa-install-dismissal:v1";
export const PWA_INSTALL_SESSION_DISMISSAL_KEY = "kotse:pwa-install-dismissed:session";

export const FIRST_DISMISSAL_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1_000;
export const REPEAT_DISMISSAL_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1_000;

export type PwaPlatform = "windows" | "macos" | "android" | "ios" | "ipados" | "other";
export type PwaDeviceType = "desktop" | "phone" | "tablet" | "unknown";
export type PwaBrowser = "chrome" | "edge" | "safari" | "firefox" | "other";
export type PwaFallback = "ios-safari" | "ios-other" | "mac-safari" | null;

export interface PwaEnvironment {
  readonly platform: PwaPlatform;
  readonly deviceType: PwaDeviceType;
  readonly browser: PwaBrowser;
  readonly fallback: PwaFallback;
  readonly isStandalone: boolean;
  readonly isSecureContext: boolean;
}

export interface InstallDismissalRecord {
  readonly dismissedAt: number;
  readonly count: number;
}

export interface PwaNavigatorSignals {
  readonly userAgent: string;
  readonly platform?: string;
  readonly maxTouchPoints?: number;
  readonly standalone?: boolean;
  readonly isSecureContext: boolean;
  readonly displayModeStandalone: boolean;
}

export interface InstallPresentationCopy {
  readonly eyebrow: string;
  readonly title: string;
  readonly summary: string;
  readonly instructionsTitle: string;
  readonly instructionsIntro: string;
  readonly steps: readonly string[];
}

export function detectPwaPlatform(
  userAgent: string,
  navigatorPlatform = "",
  maxTouchPoints = 0,
): Pick<PwaEnvironment, "platform" | "deviceType"> {
  const ua = userAgent.toLowerCase();
  const platform = navigatorPlatform.toLowerCase();

  if (/ipad/.test(ua) || (platform.includes("mac") && maxTouchPoints > 1)) {
    return { platform: "ipados", deviceType: "tablet" };
  }
  if (/iphone|ipod/.test(ua)) return { platform: "ios", deviceType: "phone" };
  if (/android/.test(ua)) {
    return { platform: "android", deviceType: /mobile/.test(ua) ? "phone" : "tablet" };
  }
  if (/windows|win32|win64/.test(`${ua} ${platform}`)) {
    return { platform: "windows", deviceType: "desktop" };
  }
  if (/macintosh|mac os x/.test(ua) || platform.includes("mac")) {
    return { platform: "macos", deviceType: "desktop" };
  }
  return { platform: "other", deviceType: "unknown" };
}

export function detectPwaBrowser(userAgent: string): PwaBrowser {
  const ua = userAgent.toLowerCase();
  if (/edg\//.test(ua) || /edgios/.test(ua) || /edga/.test(ua)) return "edge";
  if (/crios/.test(ua) || /chrome\//.test(ua) || /chromium/.test(ua)) return "chrome";
  if (/fxios/.test(ua) || /firefox\//.test(ua)) return "firefox";
  if (/safari\//.test(ua)) return "safari";
  return "other";
}

export function getPwaFallback(platform: PwaPlatform, browser: PwaBrowser): PwaFallback {
  if (platform === "ios" || platform === "ipados") {
    return browser === "safari" ? "ios-safari" : "ios-other";
  }
  if (platform === "macos" && browser === "safari") return "mac-safari";
  return null;
}

export function detectPwaEnvironment(signals: PwaNavigatorSignals): PwaEnvironment {
  const detectedPlatform = detectPwaPlatform(
    signals.userAgent,
    signals.platform,
    signals.maxTouchPoints,
  );
  const browser = detectPwaBrowser(signals.userAgent);
  return {
    ...detectedPlatform,
    browser,
    fallback: getPwaFallback(detectedPlatform.platform, browser),
    isStandalone: Boolean(signals.standalone || signals.displayModeStandalone),
    isSecureContext: signals.isSecureContext,
  };
}

export function parseInstallDismissal(raw: string | null): InstallDismissalRecord | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "dismissedAt" in parsed &&
      "count" in parsed &&
      typeof parsed.dismissedAt === "number" &&
      Number.isFinite(parsed.dismissedAt) &&
      parsed.dismissedAt >= 0 &&
      typeof parsed.count === "number" &&
      Number.isInteger(parsed.count) &&
      parsed.count > 0
    ) {
      return { dismissedAt: parsed.dismissedAt, count: parsed.count };
    }
  } catch {
    return null;
  }
  return null;
}

export function dismissalCooldownMs(record: InstallDismissalRecord): number {
  return record.count > 1 ? REPEAT_DISMISSAL_COOLDOWN_MS : FIRST_DISMISSAL_COOLDOWN_MS;
}

export function isInstallDismissalCoolingDown(
  record: InstallDismissalRecord | null,
  now = Date.now(),
): boolean {
  if (!record) return false;
  return now - record.dismissedAt < dismissalCooldownMs(record);
}

export function nextInstallDismissal(
  current: InstallDismissalRecord | null,
  now = Date.now(),
): InstallDismissalRecord {
  return { dismissedAt: now, count: (current?.count ?? 0) + 1 };
}

export function getInstallPresentationCopy(environment: PwaEnvironment): InstallPresentationCopy {
  if (environment.platform === "ios" || environment.platform === "ipados") {
    const device = environment.platform === "ipados" ? "iPad" : "iPhone";
    const openSafariStep = environment.browser === "safari"
      ? []
      : ["Open this page in Safari before continuing."];
    return {
      eyebrow: `${device} web app`,
      title: `Install Kotse on your ${device}`,
      summary: "Keep Kotse one tap away and use core calculations even when your connection is unavailable.",
      instructionsTitle: `Add Kotse to your ${device}`,
      instructionsIntro: environment.browser === "safari"
        ? "Use Safari to add Kotse as a web app."
        : "This browser cannot install Kotse directly on this device.",
      steps: [
        ...openSafariStep,
        "Tap the Share button in Safari.",
        "Choose Add to Home Screen.",
        "Turn on Open as Web App, then tap Add.",
      ],
    };
  }

  if (environment.platform === "macos" && environment.browser === "safari") {
    return {
      eyebrow: "macOS web app",
      title: "Install Kotse on your Mac",
      summary: "Open Kotse from your Dock in a focused app window, with core calculations available offline.",
      instructionsTitle: "Add Kotse to your Dock",
      instructionsIntro: "Safari supports web apps on compatible versions of macOS.",
      steps: [
        "Choose File, then Add to Dock in Safari.",
        "You can also choose Share, then Add to Dock.",
        "Confirm the app name and select Add.",
      ],
    };
  }

  if (environment.platform === "windows") {
    return {
      eyebrow: "Windows app",
      title: "Install Kotse on Windows",
      summary: "Open Kotse from your Start menu in a focused app window, with core calculations available offline.",
      instructionsTitle: "Install Kotse on Windows",
      instructionsIntro: "Your browser will guide you through the remaining step.",
      steps: ["Select Install app.", "Review the browser confirmation, then select Install."],
    };
  }

  if (environment.browser === "firefox") {
    // Firefox never fires beforeinstallprompt and has no "Install app" control, so the generic
    // copy below would point at something that does not exist.
    const androidSteps = [
      "Open the browser menu.",
      "Choose Install or Add to Home screen.",
      "Confirm the app name, then select Add.",
    ];
    return {
      eyebrow: "Firefox web app",
      title: "Add Kotse to your device",
      summary: "Keep Kotse one tap away and use core calculations even when your connection is unavailable.",
      instructionsTitle: "Add Kotse from the Firefox menu",
      instructionsIntro: environment.deviceType === "desktop"
        ? "Firefox on this device cannot install web apps. Bookmark Kotse, or open it in Chrome or Edge to install it."
        : "Firefox adds web apps from its browser menu.",
      steps: environment.deviceType === "desktop"
        ? ["Open the browser menu.", "Choose Bookmark this page to keep Kotse close.", "For an installable app window, open Kotse in Chrome or Edge."]
        : androidSteps,
    };
  }

  if (environment.platform === "android") {
    return {
      eyebrow: environment.deviceType === "tablet" ? "Android tablet app" : "Android app",
      title: "Install Kotse on Android",
      summary: "Keep Kotse on your Home screen and use core calculations even when your connection is unavailable.",
      instructionsTitle: "Install Kotse on Android",
      instructionsIntro: "Your browser will guide you through the remaining step.",
      steps: ["Select Install app.", "Review the browser confirmation, then select Install."],
    };
  }

  return {
    eyebrow: environment.platform === "macos" ? "macOS app" : "Web app",
    title: environment.platform === "macos" ? "Install Kotse on your Mac" : "Install Kotse",
    summary: "Open Kotse in a focused app window, with core calculations available offline.",
    instructionsTitle: "Install Kotse",
    instructionsIntro: "Your browser will guide you through the remaining step.",
    steps: ["Select Install app.", "Review the browser confirmation, then select Install."],
  };
}

export function reportMeaningfulPwaInteraction(area: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PWA_MEANINGFUL_INTERACTION_EVENT, {
    detail: { area: area.slice(0, 80) },
  }));
}
