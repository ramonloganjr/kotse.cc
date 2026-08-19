import assert from "node:assert/strict";
import test from "node:test";
import {
  FIRST_DISMISSAL_COOLDOWN_MS,
  REPEAT_DISMISSAL_COOLDOWN_MS,
  detectPwaBrowser,
  detectPwaEnvironment,
  detectPwaPlatform,
  getInstallPresentationCopy,
  isInstallDismissalCoolingDown,
  nextInstallDismissal,
  parseInstallDismissal,
} from "../../lib/infrastructure/pwa-install";

const WINDOWS_CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/127.0.0.0 Safari/537.36";
const MAC_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.6 Safari/605.1.15";
const ANDROID_CHROME = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/127.0.0.0 Mobile Safari/537.36";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/127.0.0.0 Mobile/15E148 Safari/604.1";

test("detects desktop and mobile installation environments without assuming one browser API", () => {
  assert.deepEqual(detectPwaPlatform(WINDOWS_CHROME, "Win32", 0), {
    platform: "windows",
    deviceType: "desktop",
  });
  assert.deepEqual(detectPwaPlatform(ANDROID_CHROME, "Linux armv8l", 5), {
    platform: "android",
    deviceType: "phone",
  });
  assert.deepEqual(detectPwaPlatform(MAC_SAFARI, "MacIntel", 0), {
    platform: "macos",
    deviceType: "desktop",
  });
  assert.deepEqual(detectPwaPlatform(MAC_SAFARI, "MacIntel", 5), {
    platform: "ipados",
    deviceType: "tablet",
  });
  assert.equal(detectPwaBrowser(WINDOWS_CHROME), "chrome");
  assert.equal(detectPwaBrowser(MAC_SAFARI), "safari");
  assert.equal(detectPwaBrowser(IPHONE_CHROME), "chrome");
});

test("marks standalone launches as installed and selects platform-specific fallbacks", () => {
  const installed = detectPwaEnvironment({
    userAgent: WINDOWS_CHROME,
    platform: "Win32",
    isSecureContext: true,
    displayModeStandalone: true,
  });
  assert.equal(installed.isStandalone, true);
  assert.equal(installed.fallback, null);

  const iosChrome = detectPwaEnvironment({
    userAgent: IPHONE_CHROME,
    platform: "iPhone",
    maxTouchPoints: 5,
    isSecureContext: true,
    displayModeStandalone: false,
  });
  assert.equal(iosChrome.platform, "ios");
  assert.equal(iosChrome.fallback, "ios-other");
  assert.match(getInstallPresentationCopy(iosChrome).steps[0], /Safari/);

  const macSafari = detectPwaEnvironment({
    userAgent: MAC_SAFARI,
    platform: "MacIntel",
    isSecureContext: true,
    displayModeStandalone: false,
  });
  assert.equal(macSafari.fallback, "mac-safari");
  assert.match(getInstallPresentationCopy(macSafari).steps.join(" "), /Add to Dock/);
});

test("applies a longer cooldown after repeated dismissals and rejects malformed storage", () => {
  const now = Date.UTC(2026, 7, 20);
  const first = nextInstallDismissal(null, now);
  const second = nextInstallDismissal(first, now + FIRST_DISMISSAL_COOLDOWN_MS + 1);
  assert.equal(first.count, 1);
  assert.equal(second.count, 2);
  assert.equal(isInstallDismissalCoolingDown(first, now + FIRST_DISMISSAL_COOLDOWN_MS - 1), true);
  assert.equal(isInstallDismissalCoolingDown(first, now + FIRST_DISMISSAL_COOLDOWN_MS), false);
  assert.equal(isInstallDismissalCoolingDown(second, second.dismissedAt + REPEAT_DISMISSAL_COOLDOWN_MS - 1), true);
  assert.deepEqual(parseInstallDismissal(JSON.stringify(first)), first);
  assert.equal(parseInstallDismissal("not-json"), null);
  assert.equal(parseInstallDismissal('{"dismissedAt":-1,"count":0}'), null);
});

test("keeps all installation copy free of em dashes", () => {
  for (const environment of [
    detectPwaEnvironment({ userAgent: WINDOWS_CHROME, platform: "Win32", isSecureContext: true, displayModeStandalone: false }),
    detectPwaEnvironment({ userAgent: MAC_SAFARI, platform: "MacIntel", isSecureContext: true, displayModeStandalone: false }),
    detectPwaEnvironment({ userAgent: ANDROID_CHROME, platform: "Linux armv8l", isSecureContext: true, displayModeStandalone: false }),
    detectPwaEnvironment({ userAgent: IPHONE_CHROME, platform: "iPhone", isSecureContext: true, displayModeStandalone: false }),
  ]) {
    assert.doesNotMatch(JSON.stringify(getInstallPresentationCopy(environment)), /\u2014/);
  }
});
