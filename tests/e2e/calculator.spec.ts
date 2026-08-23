import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Know the real cost/i })).toBeVisible();
  await expect(page.locator(".app-frame")).toHaveAttribute("data-hydrated", "true");
});

/**
 * The calculator now opens empty, so any test that needs a result enters the independently
 * verified fixture first: AED 44,292 principal, 3.59% flat, 60 months -> AED 870.71.
 */
async function enterVerifiedFixture(page: import("@playwright/test").Page) {
  await page.getByLabel("Currency").selectOption("AED");
  await page.getByLabel("Vehicle price").fill("55365");
  await page.getByLabel("Down payment").fill("11073");
  await page.getByLabel("Annual interest rate").fill("3.59");
  await page.getByLabel("Custom term").fill("60");
  await expect(page.getByText(/AED\s*870\.71/).first()).toBeVisible();
}

test("opens a first visit with every field empty in both workspaces", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Ready for a new calculation" })).toBeVisible();
  await expect(page.getByLabel("Currency")).toHaveValue("");
  await expect(page.getByLabel("Currency")).toHaveClass("select-placeholder");
  await expect(page.getByLabel("Vehicle price")).toHaveValue("");
  await expect(page.getByLabel("Down payment")).toHaveValue("");
  await expect(page.getByLabel("Annual interest rate")).toHaveValue("");
  await expect(page.getByLabel("Custom term")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Fixed amount" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Flat rate" })).toHaveAttribute("aria-pressed", "true");
  // Nothing has been entered yet, so the first visit must not open on validation errors.
  await expect(page.locator(".field-error")).toHaveCount(0);
  await expect(page.locator(".advanced-card")).not.toHaveAttribute("open", "");

  await page.locator(".advanced-card summary").click();
  await expect(page.getByLabel("Processing fee")).toHaveValue("");
  await expect(page.getByLabel("Bank fee")).toHaveValue("");
  await expect(page.getByLabel("Insurance")).toHaveValue("");
  await expect(page.getByLabel("Registration")).toHaveValue("");
  await expect(page.getByLabel("Balloon / final payment")).toHaveValue("");
  await expect(page.getByLabel("Additional monthly payment")).toHaveValue("");
  await page.locator(".advanced-card summary").click();

  await page.getByLabel("Workspace").selectOption("dealership");
  await expect(page.getByRole("heading", { name: "Ready for a new calculation" })).toBeVisible();
  await expect(page.getByLabel("Vehicle price")).toHaveValue("");
  await expect(page.getByLabel("Annual interest rate")).toHaveValue("");
  await expect(page.locator(".field-error")).toHaveCount(0);
  for (const label of [
    "Customer reference",
    "Estimate reference",
    "Vehicle year",
    "Make",
    "Model",
    "Trim / variant",
    "Stock / listing reference",
    "Organization / dealership",
    "Prepared by",
    "Market / country",
  ]) {
    await expect(page.getByLabel(label)).toHaveValue("");
  }
});

test("never restores a saved scenario into the form on a later visit", async ({ page }) => {
  await enterVerifiedFixture(page);
  await page.getByRole("button", { name: /Save scenario/i }).click();
  await page.getByLabel("Scenario name").fill("Earlier estimate");
  await page
    .getByRole("dialog", { name: "Name this scenario" })
    .getByRole("button", { name: "Save scenario", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("saved on this device");

  await page.reload();
  await expect(page.locator(".app-frame")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByRole("heading", { name: "Ready for a new calculation" })).toBeVisible();
  await expect(page.getByLabel("Currency")).toHaveValue("");
  await expect(page.getByLabel("Vehicle price")).toHaveValue("");
  await expect(page.getByLabel("Annual interest rate")).toHaveValue("");
  await expect(page.locator(".field-error")).toHaveCount(0);

  // The estimate is not restored, but it is also not lost.
  await page.getByRole("button", { name: "Scenarios" }).first().click();
  await expect(page.getByRole("heading", { name: "Earlier estimate" })).toBeVisible();
});

test("calculates the verified fixture and exposes its formula", async ({ page }) => {
  await expect(page.getByText("YOUR FINANCING", { exact: true })).toHaveCSS(
    "text-decoration-line",
    "none",
  );
  await enterVerifiedFixture(page);
  await page.getByRole("button", { name: /How was this calculated/i }).click();
  await expect(page.getByRole("dialog", { name: /Monthly installment/i })).toBeVisible();
  await expect(page.getByText(/Payment = \(Principal \+ Total interest/)).toBeVisible();
  await page.getByRole("button", { name: /Close calculation explanation/i }).click();
});

test("clears every financing input and transient result without deleting saved scenarios", async ({ page }) => {
  await page.getByLabel("Currency").selectOption("PHP");
  await page.getByLabel("Vehicle price").fill("800000");
  await page.getByRole("button", { name: "Percentage" }).click();
  await page.getByLabel("Down payment").fill("20");
  await page.getByRole("button", { name: "Reducing balance" }).click();
  await page.getByLabel("Annual interest rate").fill("6.25");
  await page.getByLabel("Custom term").fill("36");
  await page.locator(".advanced-card summary").click();
  await page.getByLabel("Processing fee").fill("2500");
  await page.getByLabel("Balloon / final payment").fill("50000");
  await page.getByLabel("Additional monthly payment").fill("1000");
  await page.getByLabel("My monthly target").fill("25000");
  await page.getByLabel("Dealer total repayment").fill("900000");

  await page.getByRole("button", { name: /Save scenario/i }).click();
  await page.getByLabel("Scenario name").fill("Philippines comparison");
  await page
    .getByRole("dialog", { name: "Name this scenario" })
    .getByRole("button", { name: "Save scenario", exact: true })
    .click();

  const clearButton = page.getByRole("button", { name: "Clear form" });
  const clearButtonBox = await clearButton.boundingBox();
  expect(clearButtonBox).not.toBeNull();
  expect(clearButtonBox!.height).toBeGreaterThanOrEqual(44);
  expect(clearButtonBox!.width).toBeGreaterThanOrEqual(44);
  await clearButton.click();

  await expect(page.getByRole("heading", { name: "Ready for a new calculation" })).toBeVisible();
  await expect(page.getByLabel("Vehicle price")).toHaveValue("");
  await expect(page.getByLabel("Currency")).toHaveValue("");
  await expect(page.getByLabel("Currency")).toHaveClass("select-placeholder");
  await expect(page.getByLabel("Currency")).toHaveCSS("font-weight", "400");
  await expect(page.getByLabel("Down payment")).toHaveValue("");
  await expect(page.getByLabel("Annual interest rate")).toHaveValue("");
  await expect(page.getByLabel("Custom term")).toHaveValue("");
  await expect(page.getByLabel("Processing fee")).toHaveValue("");
  await expect(page.getByLabel("Balloon / final payment")).toHaveValue("");
  await expect(page.getByLabel("Additional monthly payment")).toHaveValue("");
  await expect(page.locator(".advanced-card")).not.toHaveAttribute("open", "");
  await expect(page.getByRole("button", { name: "Fixed amount" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Flat rate" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".field-error")).toHaveCount(0);
  await expect(page.getByLabel("Vehicle price")).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("Form cleared. Saved scenarios were not deleted.");
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("kotse-car-loan:scenarios:v1")))
    .toContain("Philippines comparison");

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Currency")).toHaveValue("PHP");
  await expect(page.getByLabel("Vehicle price")).toHaveValue("800000");
  await expect(page.getByLabel("My monthly target")).toHaveValue("25000");
  await expect(page.getByLabel("Dealer total repayment")).toHaveValue("900000");
  await expect(page.getByLabel("Processing fee")).toHaveValue("2500");
  await expect(page.locator(".advanced-card")).toHaveAttribute("open", "");
  await expect(page.getByRole("status")).toHaveText("Previous form values restored.");
});

test("keeps every dropdown chevron consistently inset in LTR and RTL layouts", async ({ page }) => {
  await page.locator(".advanced-card summary").click();
  const controls = page.locator(".select-control");
  await expect(controls).toHaveCount(6);

  for (let index = 0; index < 6; index += 1) {
    const control = controls.nth(index);
    const icon = control.locator(":scope > .app-icon");
    const [controlBox, iconBox] = await Promise.all([control.boundingBox(), icon.boundingBox()]);
    expect(controlBox).not.toBeNull();
    expect(iconBox).not.toBeNull();
    expect(controlBox!.height).toBeGreaterThanOrEqual(52);
    expect(Math.abs(controlBox!.x + controlBox!.width - iconBox!.x - iconBox!.width - 16))
      .toBeLessThanOrEqual(1);
    await expect(control.locator("select")).toHaveCSS("appearance", "none");
    await expect(control.locator("select")).toHaveCSS("padding-right", "44px");
  }

  await page.locator("html").evaluate((element) => element.setAttribute("dir", "rtl"));
  const rtlControl = controls.first();
  const rtlIcon = rtlControl.locator(":scope > .app-icon");
  const [rtlControlBox, rtlIconBox] = await Promise.all([
    rtlControl.boundingBox(),
    rtlIcon.boundingBox(),
  ]);
  expect(rtlControlBox).not.toBeNull();
  expect(rtlIconBox).not.toBeNull();
  expect(Math.abs(rtlIconBox!.x - rtlControlBox!.x - 16)).toBeLessThanOrEqual(1);
  await expect(rtlControl.locator("select")).toHaveCSS("padding-left", "44px");
});

test("uses regular, bounded placeholder typography across shared text fields", async ({ page }) => {
  await page.getByLabel("Workspace").selectOption("dealership");
  const placeholderInputs = page.locator(".consultation-content input[placeholder]");
  await expect(placeholderInputs).toHaveCount(10);

  for (let index = 0; index < 10; index += 1) {
    const input = placeholderInputs.nth(index);
    const styles = await input.evaluate((element) => {
      const input = element as HTMLInputElement;
      const inputStyle = getComputedStyle(element);
      const placeholderStyle = getComputedStyle(element, "::placeholder");
      const canvasContext = document.createElement("canvas").getContext("2d");
      if (canvasContext) {
        canvasContext.font = `${placeholderStyle.fontStyle} ${placeholderStyle.fontWeight} ${placeholderStyle.fontSize} ${placeholderStyle.fontFamily}`;
      }
      // Firefox reports clientWidth for native text inputs without the inline padding,
      // while Chromium and WebKit include it. Start from the rendered border box so the
      // fit check measures the same physical space in every engine.
      const availableWidth = input.getBoundingClientRect().width
        - Number.parseFloat(inputStyle.borderInlineStartWidth)
        - Number.parseFloat(inputStyle.borderInlineEndWidth)
        - Number.parseFloat(inputStyle.paddingInlineStart)
        - Number.parseFloat(inputStyle.paddingInlineEnd);
      const placeholderWidth = canvasContext?.measureText(input.placeholder).width ?? 0;
      return {
        inputWeight: inputStyle.fontWeight,
        inputLineHeight: inputStyle.lineHeight,
        placeholderWeight: placeholderStyle.fontWeight,
        placeholderSize: placeholderStyle.fontSize,
        placeholderOpacity: placeholderStyle.opacity,
        textOverflow: inputStyle.textOverflow,
        whiteSpace: inputStyle.whiteSpace,
        placeholderFits: placeholderWidth <= availableWidth + 1,
      };
    });
    expect(styles.placeholderWeight).toBe("400");
    expect(styles.inputWeight).toBe("650");
    expect(styles.inputLineHeight).toBe("21.6px");
    expect(styles.placeholderSize).toBe("14px");
    expect(styles.placeholderOpacity).toBe("1");
    expect(styles.textOverflow).toBe("ellipsis");
    expect(styles.whiteSpace).toBe("nowrap");
    expect(styles.placeholderFits).toBe(true);

    const [inputBox, controlBox] = await Promise.all([
      input.boundingBox(),
      input.locator("xpath=..").boundingBox(),
    ]);
    expect(inputBox).not.toBeNull();
    expect(controlBox).not.toBeNull();
    expect(inputBox!.x).toBeGreaterThanOrEqual(controlBox!.x);
    expect(inputBox!.x + inputBox!.width).toBeLessThanOrEqual(
      controlBox!.x + controlBox!.width + 1,
    );
  }
});

test("switches to reducing balance and produces a zero-residual schedule", async ({ page }) => {
  await enterVerifiedFixture(page);
  await page.getByRole("button", { name: "Reducing balance" }).click();
  await page.getByRole("button", { name: "Schedule" }).first().click();
  await expect(page.getByRole("heading", { name: /Your balance, payment by payment/i })).toBeVisible();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(60);
  await expect(rows.last()).toContainText(/AED\s*0\.00/);
});

test("compares a custom selected term with common alternatives", async ({ page }) => {
  await enterVerifiedFixture(page);
  await page.getByLabel("Custom term").fill("42");
  await page.getByRole("button", { name: /^Compare/i }).click();
  await expect(page.getByRole("rowheader", { name: /42 months Selected/i })).toBeVisible();
  await expect(page.getByRole("table", { name: /Comparison of common loan terms/i })).toBeVisible();
});

test("saves and reopens a private scenario", async ({ page }) => {
  await enterVerifiedFixture(page);
  await page.getByRole("button", { name: /Save scenario/i }).click();
  await page.getByLabel("Scenario name").fill("20% down plan");
  await page
    .getByRole("dialog", { name: "Name this scenario" })
    .getByRole("button", { name: "Save scenario", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("saved on this device");
  await page.getByRole("button", { name: "Scenarios" }).first().click();
  await expect(page.getByRole("heading", { name: "20% down plan" })).toBeVisible();
  await page.getByRole("button", { name: "Open and edit" }).click();
  await expect(page.getByLabel("Vehicle price")).toHaveValue("55365");
});

test("adapts between car buyer and dealership workflows and compares consultation scenarios", async ({ page }) => {
  await expect(page.getByLabel("Workspace")).toHaveValue("buyer");
  await expect(page.getByLabel("Customer reference")).toHaveCount(0);

  await expect(page.getByLabel("Workspace").locator("option")).toHaveCount(2);
  await enterVerifiedFixture(page);
  await page.getByLabel("Workspace").selectOption("dealership");
  await expect(page.getByRole("heading", { name: "Turn vehicle details into clear financing scenarios." })).toBeVisible();
  await expect(page.getByLabel("Customer reference")).toBeVisible();
  await page.getByLabel("Customer reference").fill("CLIENT-014");
  await page.getByLabel("Estimate reference").fill("EST-2026-014");
  await page.getByLabel("Vehicle year").fill("2026");
  await page.getByLabel("Make").fill("Kotse Motors");
  await page.getByLabel("Model").fill("Atlas");
  await page.getByLabel("Organization / dealership").fill("Example Automotive");
  await page.getByLabel("Prepared by").fill("Sales Team A");

  await expect(page.locator(".estimate-context-summary")).toContainText("CLIENT-014");
  await expect(page.locator(".estimate-context-summary")).toContainText("2026 Kotse Motors Atlas");
  await page.getByRole("button", { name: "Save consultation scenario" }).click();
  await page.getByLabel("Scenario name").fill("60 month customer option");
  await page
    .getByRole("dialog", { name: "Name this scenario" })
    .getByRole("button", { name: "Save consultation scenario", exact: true })
    .click();

  await page.getByLabel("Custom term").fill("48");
  await page.getByRole("button", { name: "Save consultation scenario" }).click();
  await page.getByLabel("Scenario name").fill("48 month customer option");
  await page
    .getByRole("dialog", { name: "Name this scenario" })
    .getByRole("button", { name: "Save consultation scenario", exact: true })
    .click();

  const stored = await page.evaluate(() => JSON.parse(
    localStorage.getItem("kotse-car-loan:scenarios:v1") ?? "[]",
  ));
  expect(stored[0].workspace).toMatchObject({
    audience: "dealership",
    customerReference: "CLIENT-014",
    vehicleModel: "Atlas",
    organizationName: "Example Automotive",
  });

  await page.getByRole("button", { name: "Scenarios" }).first().click();
  const comparison = page.getByRole("table", { name: "Comparison of saved vehicle financing scenarios" });
  await expect(comparison).toBeVisible();
  await expect(comparison.getByRole("row", { name: /Use case Dealership Dealership/i })).toBeVisible();
  await expect(comparison).toContainText("2026 Kotse Motors Atlas");
  await expect(page.getByRole("heading", { name: "60 month customer option" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "48 month customer option" })).toBeVisible();
});

test("navigates between pages through in-app links without a full reload", async ({ page }) => {
  // A broken client-side navigation is invisible in dev and total in production: the link is
  // present and correct, the click is swallowed, and nothing happens. Assert the outcome.
  await page.evaluate(() => { (window as Window & { __navMarker?: true }).__navMarker = true; });

  await page.getByRole("contentinfo").getByRole("link", { name: "Terms of Use" }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(page.getByRole("heading", { level: 1, name: "Terms of Use" })).toBeVisible();

  for (const [link, heading, path] of [
    ["Privacy Policy", "Privacy Policy", "/privacy"],
    ["Disclaimer", "Financial Disclaimer", "/disclaimer"],
    ["About", "Understand the full cost before you commit.", "/about"],
  ] as const) {
    await page.getByRole("navigation", { name: "Application information" }).getByRole("link", { name: link }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }

  await page.goBack();
  await expect(page).toHaveURL(/\/disclaimer$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/about$/);

  // The marker survives only if every hop stayed a client-side transition.
  expect(await page.evaluate(() => (window as Window & { __navMarker?: true }).__navMarker)).toBe(true);

  await page.getByRole("link", { name: /home/i }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".app-frame")).toHaveAttribute("data-hydrated", "true");
});

test("provides accessible, versioned legal policies from the application footer", async ({ page }) => {
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  await expect(page.getByLabel("Policy publication details")).toContainText("1.2.0");
  await expect(page.getByLabel("Policy publication details")).toContainText("20 August 2026");
  await expect(page.getByRole("navigation", { name: "On this Privacy Policy page" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your rights and choices" })).toBeVisible();
  expect(await page.locator(".policy-document").innerText()).not.toContain("—");
  await page.locator("html[data-theme]").waitFor();
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("navigation", { name: "Application information" }).getByRole("link", { name: "Terms of Use" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Terms of Use" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Car Loan Finance Estimator home" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("presents a responsive About experience with safe, accessible developer links", async ({ page }) => {
  await page.getByRole("contentinfo").getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "Understand the full cost before you commit." })).toBeVisible();
  await expect(page.getByLabel("Application details")).toContainText("1.0.0");
  await expect(page.getByLabel("Supported ISO 4217 currencies").getByRole("listitem")).toHaveCount(16);
  await expect(page.getByRole("heading", { name: /^Ramon Logan Jr\./i })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Developed by");
  await expect(page.getByRole("heading", { name: "Built for inspection, learning, and contribution." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Open source licenses" })).toContainText("MIT");
  await expect(page.getByRole("navigation", { name: "Open source licenses" })).toContainText("CC BY 4.0");
  await expect(page.getByRole("link", { name: "MIT License, opens in a new tab" })).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByRole("link", { name: /Creative Commons Attribution 4\.0 International, opens in a new tab/i })).toHaveAttribute("rel", "noopener noreferrer");

  const developerLinks = page.locator(".about-developer .developer-links a");
  await expect(developerLinks).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    const link = developerLinks.nth(index);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const box = await link.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }

  const developerSection = page.locator(".about-developer");
  await expect(developerSection.getByRole("link", { name: /Ramon Logan Jr\. on LinkedIn, opens in a new tab/i })).toBeVisible();
  await expect(developerSection.getByRole("link", { name: /Kotse GitHub repository, opens in a new tab/i })).toBeVisible();
  expect(await page.locator(".about-main").innerText()).not.toContain("—");
});

test("renders compact footer social links as icons without circular containers", async ({ page }) => {
  await expect(page.getByRole("contentinfo")).not.toContainText("Developed by");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Open source initiative, MIT and CC BY 4.0" })).toHaveAttribute("href", "/about#open-source");
  const compactLinks = page.locator(".site-footer .developer-links-compact a");
  await expect(compactLinks).toHaveCount(3);

  for (let index = 0; index < 3; index += 1) {
    const link = compactLinks.nth(index);
    await expect(link).toHaveCSS("border-top-width", "0px");
    await expect(link).toHaveCSS("border-radius", "0px");
    await expect(link).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const box = await link.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
});

test("exports official Kotse reports in every supported format", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes("mobile"), "The export renderer is covered once on desktop.");
  test.setTimeout(240_000);
  await enterVerifiedFixture(page);
  await page.getByLabel("Workspace").selectOption("dealership");
  await page.getByLabel("Customer reference").fill("CLIENT-014");
  await page.getByLabel("Vehicle year").fill("2026");
  await page.getByLabel("Make").fill("Kotse Motors");
  await page.getByLabel("Model").fill("Atlas");
  await page.getByLabel("Organization / dealership").fill("Example Automotive");
  await page.getByRole("button", { name: "Reducing balance" }).click();

  // Long reports are exported as several images so no single canvas exceeds the area mobile
  // Safari will rasterize, so a format may produce one file or a numbered sequence.
  const downloadAll = async (buttonName: string, extension: string) => {
    const menu = page.locator(".export-menu");
    if (!(await menu.evaluate((element) => element.hasAttribute("open")))) {
      await menu.locator("summary").click();
    }
    const downloads: import("@playwright/test").Download[] = [];
    const collect = (download: import("@playwright/test").Download) => downloads.push(download);
    page.on("download", collect);
    await page.getByRole("button", { name: buttonName, exact: true }).click();
    await expect.poll(() => downloads.length, { timeout: 60_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1_500);
    page.off("download", collect);

    const pattern = downloads.length === 1
      ? new RegExp(`-kotse-financing-report\\.${extension}$`)
      : new RegExp(`-kotse-financing-report-part-\\d+-of-${downloads.length}\\.${extension}$`);
    const buffers: Buffer[] = [];
    for (const download of downloads) {
      expect(download.suggestedFilename()).toMatch(pattern);
      const path = await download.path();
      expect(path).not.toBeNull();
      buffers.push(await readFile(path!));
    }
    return buffers;
  };
  const downloadAndRead = async (buttonName: string, extension: string) =>
    (await downloadAll(buttonName, extension))[0];

  const pdf = await downloadAndRead("PDF report", "pdf");
  expect(pdf.subarray(0, 8).toString()).toBe("%PDF-1.4");
  expect(pdf.length).toBeGreaterThan(100_000);
  expect(pdf.toString("latin1")).toContain("Car Loan Finance Estimator");
  // The report carries a real text layer, so it is selectable, searchable, and readable by
  // assistive technology rather than being a picture of a document.
  expect(pdf.toString("latin1")).toContain("/BaseFont /Helvetica");
  expect(pdf.toString("latin1")).toContain("3 Tr");
  expect(pdf.toString("latin1")).toContain("/Lang (en)");

  // iOS and iPadOS Safari refuse to rasterize a canvas above 16,777,216 pixels, so every
  // exported image must stay under that area.
  const MAX_CANVAS_AREA = 16_777_216;
  const pngParts = await downloadAll("PNG image", "png");
  for (const png of pngParts) {
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16) * png.readUInt32BE(20)).toBeLessThanOrEqual(MAX_CANVAS_AREA);
  }

  const jpegParts = await downloadAll("JPEG image", "jpg");
  for (const jpeg of jpegParts) expect(jpeg.subarray(0, 3).toString("hex")).toBe("ffd8ff");

  const menu = page.locator(".export-menu");
  if (!(await menu.evaluate((element) => element.hasAttribute("open")))) {
    await menu.locator("summary").click();
  }
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Print-ready", exact: true }).click();
  const popup = await popupPromise;
  await expect(popup.getByRole("img", { name: "Kotse" })).toBeVisible();
  await expect(popup.locator(".estimate-status")).toContainText("NOT A LENDER QUOTATION");
  await expect(popup.locator(".estimate-context")).toContainText("CLIENT-014");
  await expect(popup.locator(".estimate-context")).toContainText("2026 Kotse Motors Atlas");
  await expect(popup.locator(".estimate-context")).toContainText("Example Automotive");
  await expect(popup.locator(".audit-card")).toHaveCount(6);
  await expect(popup.locator("tbody tr")).toHaveCount(5);
  await expect(popup.locator(".report-footer")).toContainText("Car Loan Finance Estimator");
  expect(await popup.locator("body").evaluate((element) => getComputedStyle(element).fontFamily))
    .toContain("Roboto");
  expect(await popup.locator(".payment-hero").evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe("rgb(1, 101, 225)");
});

test("prioritizes the monthly result before inputs on compact screens", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "Compact ordering is a mobile assertion.");
  const result = await page.locator(".result-card").boundingBox();
  const inputs = await page.locator(".input-panel").boundingBox();
  expect(result).not.toBeNull();
  expect(inputs).not.toBeNull();
  expect(result!.y).toBeLessThan(inputs!.y);
  await expect(page.locator(".mobile-nav")).toBeVisible();
});
