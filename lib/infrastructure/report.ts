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
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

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
  const image = await renderCombinedReportImage(pages, format);
  downloadBlob(image, reportFilename(calculation, format === "jpeg" ? "jpg" : "png"));
}

export function printReport(
  calculation: LoanCalculation,
  workspace?: FinancingWorkspaceDraft,
): void {
  printBrandedReport(buildBrandedReport(calculation, workspace));
}

export { buildBrandedReport, DISCLAIMER };
