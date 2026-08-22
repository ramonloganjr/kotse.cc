import type { LoanCalculation } from "../domain/loan";
import type { FinancingWorkspaceDraft } from "../application/financing-workspace";
import {
  renderBrandedReportPages,
  renderCombinedReportImage,
  renderReportPdf,
} from "./report-canvas";
import { buildBrandedReport, DISCLAIMER } from "./report-model";
import { printBrandedReport } from "./report-print";

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  // Firefox only honours a programmatic click on an anchor that is in the document. The object
  // URL is revoked well after the click so the browser has time to start the download on a
  // slow device, but the element itself is removed immediately.
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const delay = (ms: number) => new Promise<void>((resolve) => { window.setTimeout(resolve, ms); });

function reportFilename(calculation: LoanCalculation, extension: string): string {
  return `${calculation.id}-kotse-financing-report.${extension}`;
}

export async function exportPdf(
  calculation: LoanCalculation,
  workspace?: FinancingWorkspaceDraft,
): Promise<void> {
  const report = buildBrandedReport(calculation, workspace);
  const pages = await renderBrandedReportPages(report);
  const pdf = await renderReportPdf(pages, report);
  downloadBlob(pdf, reportFilename(calculation, "pdf"));
}

export async function exportImage(
  calculation: LoanCalculation,
  format: "png" | "jpeg",
  workspace?: FinancingWorkspaceDraft,
): Promise<void> {
  const report = buildBrandedReport(calculation, workspace);
  const pages = await renderBrandedReportPages(report);
  const extension = format === "jpeg" ? "jpg" : "png";
  // A long report is split across several images so no single canvas exceeds the size mobile
  // Safari will rasterize. One image still downloads under the plain filename.
  const images = await renderCombinedReportImage(pages, format);
  // Awaited rather than fire-and-forget, so the caller only reports success once every file
  // has actually been handed to the browser, and a failure on part two still surfaces.
  for (const [index, image] of images.entries()) {
    if (index > 0) await delay(400);
    const suffix = images.length > 1 ? `-part-${index + 1}-of-${images.length}` : "";
    downloadBlob(image, `${calculation.id}-kotse-financing-report${suffix}.${extension}`);
  }
}

export function printReport(
  calculation: LoanCalculation,
  workspace?: FinancingWorkspaceDraft,
): void {
  printBrandedReport(buildBrandedReport(calculation, workspace));
}

export { buildBrandedReport, DISCLAIMER };
