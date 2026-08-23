import type { BrandedReport, ReportAnnualRow, ReportAudit, ReportMetric } from "./report-model";

const PAGE_WIDTH = 1654;
const PAGE_HEIGHT = 2339;
const PAGE_MARGIN = 110;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;
const CONTENT_BOTTOM = 2185;
const FONT_FAMILY = '"Roboto Variable", Roboto, Arial, sans-serif';

interface DrawnText {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export interface CanvasPage {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
  readonly drawnText: DrawnText[];
  y: number;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function fillRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string,
): void {
  roundedRect(context, x, y, width, height, radius);
  context.fillStyle = color;
  context.fill();
}

function strokeRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string,
): void {
  roundedRect(context, x, y, width, height, radius);
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.stroke();
}

function splitLongWord(
  context: CanvasRenderingContext2D,
  word: string,
  maxWidth: number,
): readonly string[] {
  const parts: string[] = [];
  let part = "";
  for (const character of word) {
    const candidate = part + character;
    if (part && context.measureText(candidate).width > maxWidth) {
      parts.push(part);
      part = character;
    } else {
      part = candidate;
    }
  }
  if (part) parts.push(part);
  return parts;
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): readonly string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (context.measureText(word).width > maxWidth) {
      if (line) {
        lines.push(line);
        line = "";
      }
      const parts = splitLongWord(context, word, maxWidth);
      lines.push(...parts.slice(0, -1));
      line = parts.at(-1) ?? "";
      continue;
    }
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrappedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines?: number,
): number {
  const lines = wrapText(context, text, maxWidth);
  const visible = maxLines ? lines.slice(0, maxLines) : lines;
  visible.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
  return y + visible.length * lineHeight;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load report asset: ${source}`));
    image.src = source;
  });
}

function createPage(report: BrandedReport): CanvasPage {
  const canvas = createCanvas(PAGE_WIDTH, PAGE_HEIGHT);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas rendering is not supported by this browser.");
  context.fillStyle = report.brand.canvas;
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.textBaseline = "alphabetic";
  // Every string drawn on this page is recorded so the PDF can carry an invisible text layer
  // over the raster. Without it the export is a picture: unsearchable, unselectable, and
  // invisible to a screen reader.
  const drawnText: DrawnText[] = [];
  const nativeFillText = context.fillText.bind(context);
  context.fillText = ((text: string, x: number, y: number, maxWidth?: number) => {
    const size = Number.parseFloat(/(\d+(?:\.\d+)?)px/.exec(context.font)?.[1] ?? "16");
    if (text.trim()) drawnText.push({ text, x, y, size });
    return maxWidth === undefined ? nativeFillText(text, x, y) : nativeFillText(text, x, y, maxWidth);
  }) as CanvasRenderingContext2D["fillText"];
  return { canvas, context, drawnText, y: 0 };
}

function drawWordmark(
  context: CanvasRenderingContext2D,
  report: BrandedReport,
  logo: HTMLImageElement | null,
  x: number,
  y: number,
  width: number,
): void {
  if (logo) {
    const height = width / (1195.04 / 286.51);
    context.drawImage(logo, x, y, width, height);
    return;
  }
  context.fillStyle = report.brand.primary;
  context.font = `800 48px ${FONT_FAMILY}`;
  context.fillText("KOTSE", x, y + 48);
}

function drawPageHeader(
  page: CanvasPage,
  report: BrandedReport,
  logo: HTMLImageElement | null,
  section: string,
): void {
  const { context } = page;
  context.fillStyle = report.brand.surface;
  context.fillRect(0, 0, PAGE_WIDTH, 155);
  drawWordmark(context, report, logo, PAGE_MARGIN, 48, 270);
  context.textAlign = "right";
  context.fillStyle = report.brand.muted;
  context.font = `700 17px ${FONT_FAMILY}`;
  context.fillText(section.toUpperCase(), PAGE_WIDTH - PAGE_MARGIN, 76);
  context.font = `500 15px ${FONT_FAMILY}`;
  context.fillText(report.calculationId, PAGE_WIDTH - PAGE_MARGIN, 106);
  context.textAlign = "left";
  context.fillStyle = report.brand.primary;
  context.fillRect(0, 151, PAGE_WIDTH, 4);
}

function drawFooter(
  page: CanvasPage,
  report: BrandedReport,
  pageNumber: number,
  pageCount: number,
): void {
  const { context } = page;
  context.strokeStyle = report.brand.border;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(PAGE_MARGIN, 2225);
  context.lineTo(PAGE_WIDTH - PAGE_MARGIN, 2225);
  context.stroke();
  context.fillStyle = report.brand.muted;
  context.font = `500 15px ${FONT_FAMILY}`;
  context.fillText(`${report.brand.productName}  |  ${report.calculationId}`, PAGE_MARGIN, 2272);
  context.textAlign = "right";
  context.fillText(`Page ${pageNumber} of ${pageCount}`, PAGE_WIDTH - PAGE_MARGIN, 2272);
  context.textAlign = "left";
  context.fillStyle = report.brand.primary;
  context.fillRect(0, PAGE_HEIGHT - 12, PAGE_WIDTH, 12);
}

function drawMetric(
  context: CanvasRenderingContext2D,
  report: BrandedReport,
  metric: ReportMetric,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  fillRoundedRect(
    context,
    x,
    y,
    width,
    height,
    18,
    metric.emphasis ? report.brand.primary : report.brand.surface,
  );
  if (!metric.emphasis) strokeRoundedRect(context, x, y, width, height, 18, report.brand.border);
  context.fillStyle = metric.emphasis ? "#E7F3FF" : report.brand.muted;
  context.font = `700 16px ${FONT_FAMILY}`;
  context.fillText(metric.label.toUpperCase(), x + 24, y + 35);
  context.fillStyle = metric.emphasis ? "#FFFFFF" : report.brand.ink;
  context.font = `700 25px ${FONT_FAMILY}`;
  drawWrappedText(context, metric.value, x + 24, y + 75, width - 48, 29, 2);
}

function drawCoverPage(
  report: BrandedReport,
  logo: HTMLImageElement | null,
): CanvasPage {
  const page = createPage(report);
  const { context } = page;
  context.fillStyle = report.brand.surface;
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  drawWordmark(context, report, logo, PAGE_MARGIN, 62, 330);

  fillRoundedRect(context, 1130, 65, 414, 48, 24, "#E7F5E9");
  context.fillStyle = report.brand.success;
  context.font = `800 15px ${FONT_FAMILY}`;
  context.textAlign = "center";
  context.fillText(report.status, 1337, 96);
  context.textAlign = "left";

  const heroY = 190;
  fillRoundedRect(context, PAGE_MARGIN, heroY, CONTENT_WIDTH, 345, 28, report.brand.primary);
  context.fillStyle = "rgba(255,255,255,.13)";
  for (let x = PAGE_MARGIN + 30; x < PAGE_WIDTH - PAGE_MARGIN; x += 36) {
    for (let y = heroY + 25; y < heroY + 320; y += 36) {
      context.beginPath();
      context.arc(x, y, 2, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.fillStyle = "#E7F3FF";
  context.font = `800 18px ${FONT_FAMILY}`;
  context.fillText("ESTIMATED MONTHLY PAYMENT", PAGE_MARGIN + 56, heroY + 75);
  context.fillStyle = "#FFFFFF";
  context.font = `800 74px ${FONT_FAMILY}`;
  context.fillText(report.monthlyPayment, PAGE_MARGIN + 56, heroY + 165);
  context.fillStyle = "#E7F3FF";
  context.font = `500 20px ${FONT_FAMILY}`;
  drawWrappedText(
    context,
    report.monthlyPaymentNote,
    PAGE_MARGIN + 56,
    heroY + 216,
    760,
    28,
    2,
  );
  context.fillStyle = report.brand.secondary;
  context.fillRect(PAGE_MARGIN + 56, heroY + 282, 140, 8);

  const metaY = 570;
  fillRoundedRect(context, PAGE_MARGIN, metaY, CONTENT_WIDTH, 112, 18, report.brand.canvas);
  const metadata = [
    ["CALCULATION ID", report.calculationId],
    ["GENERATED", report.generatedAt],
    ["FINANCING CURRENCY", report.currency],
  ] as const;
  metadata.forEach(([label, value], index) => {
    const columnWidth = CONTENT_WIDTH / 3;
    const x = PAGE_MARGIN + index * columnWidth + 28;
    if (index > 0) {
      context.fillStyle = report.brand.border;
      context.fillRect(PAGE_MARGIN + index * columnWidth, metaY + 20, 2, 72);
    }
    context.fillStyle = report.brand.muted;
    context.font = `800 14px ${FONT_FAMILY}`;
    context.fillText(label, x, metaY + 37);
    context.fillStyle = report.brand.ink;
    context.font = `600 19px ${FONT_FAMILY}`;
    drawWrappedText(context, value, x, metaY + 75, columnWidth - 56, 23, 2);
  });

  context.fillStyle = report.brand.primary;
  context.font = `800 17px ${FONT_FAMILY}`;
  context.fillText("FINANCING TERMS", PAGE_MARGIN, 745);
  context.fillStyle = report.brand.ink;
  context.font = `800 34px ${FONT_FAMILY}`;
  context.fillText("The numbers behind your estimate", PAGE_MARGIN, 790);

  const metricGap = 18;
  const metricWidth = (CONTENT_WIDTH - metricGap) / 2;
  const metricHeight = 112;
  const metricsY = 830;
  report.terms.forEach((metric, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    drawMetric(
      context,
      report,
      metric,
      PAGE_MARGIN + column * (metricWidth + metricGap),
      metricsY + row * (metricHeight + metricGap),
      metricWidth,
      metricHeight,
    );
  });

  const costsY = metricsY + Math.ceil(report.terms.length / 2) * (metricHeight + metricGap) + 38;
  context.fillStyle = report.brand.primary;
  context.font = `800 17px ${FONT_FAMILY}`;
  context.fillText("COST SUMMARY", PAGE_MARGIN, costsY);
  const costWidth = (CONTENT_WIDTH - metricGap * 2) / 3;
  report.costs.forEach((metric, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    drawMetric(
      context,
      report,
      metric,
      PAGE_MARGIN + column * (costWidth + metricGap),
      costsY + 30 + row * (metricHeight + metricGap),
      costWidth,
      metricHeight,
    );
  });

  const allocationY = costsY + 30 + 2 * (metricHeight + metricGap) + 35;
  context.fillStyle = report.brand.ink;
  context.font = `800 25px ${FONT_FAMILY}`;
  context.fillText("Principal vs. interest", PAGE_MARGIN, allocationY);
  const barY = allocationY + 32;
  fillRoundedRect(context, PAGE_MARGIN, barY, CONTENT_WIDTH, 30, 15, "#E4E6EB");
  fillRoundedRect(
    context,
    PAGE_MARGIN,
    barY,
    Math.max(30, CONTENT_WIDTH * report.allocation.principalPercent / 100),
    30,
    15,
    report.brand.primary,
  );
  context.font = `600 17px ${FONT_FAMILY}`;
  context.fillStyle = report.brand.ink;
  context.fillText(`Principal ${report.allocation.principal} (${report.allocation.principalPercent.toFixed(1)}%)`, PAGE_MARGIN, barY + 70);
  context.textAlign = "right";
  context.fillText(`Interest ${report.allocation.interest}`, PAGE_WIDTH - PAGE_MARGIN, barY + 70);
  context.textAlign = "left";

  page.y = barY + 115;
  return page;
}

function startDetailPage(
  pages: CanvasPage[],
  report: BrandedReport,
  logo: HTMLImageElement | null,
  section: string,
  title: string,
  subtitle: string,
): CanvasPage {
  const page = createPage(report);
  drawPageHeader(page, report, logo, section);
  const { context } = page;
  context.fillStyle = report.brand.primary;
  context.font = `800 17px ${FONT_FAMILY}`;
  context.fillText(section.toUpperCase(), PAGE_MARGIN, 220);
  context.fillStyle = report.brand.ink;
  context.font = `800 42px ${FONT_FAMILY}`;
  context.fillText(title, PAGE_MARGIN, 276);
  context.fillStyle = report.brand.muted;
  context.font = `500 20px ${FONT_FAMILY}`;
  page.y = drawWrappedText(context, subtitle, PAGE_MARGIN, 320, CONTENT_WIDTH, 29, 3) + 30;
  pages.push(page);
  return page;
}

function auditHeight(context: CanvasRenderingContext2D, audit: ReportAudit): number {
  context.font = `600 19px ${FONT_FAMILY}`;
  const formulaLines = wrapText(context, audit.formula, CONTENT_WIDTH - 72).length;
  context.font = `500 17px ${FONT_FAMILY}`;
  const details = [audit.substituted, ...audit.intermediate, audit.rounding];
  const detailHeight = details.reduce(
    (total, value) => total + wrapText(context, value, CONTENT_WIDTH - 224).length * 25 + 16,
    0,
  );
  return 96 + formulaLines * 27 + 20 + detailHeight + 78;
}

function drawAuditCard(
  page: CanvasPage,
  report: BrandedReport,
  audit: ReportAudit,
): void {
  const { context } = page;
  const height = auditHeight(context, audit);
  fillRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, height, 22, report.brand.surface);
  strokeRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, height, 22, report.brand.border);
  context.fillStyle = report.brand.primary;
  context.fillRect(PAGE_MARGIN, page.y + 24, 7, 54);
  context.fillStyle = report.brand.ink;
  context.font = `800 27px ${FONT_FAMILY}`;
  context.fillText(audit.title, PAGE_MARGIN + 34, page.y + 55);
  let y = page.y + 96;
  context.fillStyle = report.brand.primary;
  context.font = `800 14px ${FONT_FAMILY}`;
  context.fillText("FORMULA", PAGE_MARGIN + 34, y);
  y += 32;
  context.fillStyle = report.brand.ink;
  context.font = `600 19px ${FONT_FAMILY}`;
  y = drawWrappedText(context, audit.formula, PAGE_MARGIN + 34, y, CONTENT_WIDTH - 68, 27) + 20;

  const details = [
    ["SUBSTITUTED VALUES", audit.substituted],
    ...audit.intermediate.map((value) => ["INTERMEDIATE", value] as const),
    ["ROUNDING", audit.rounding],
  ] as const;
  for (const [label, value] of details) {
    context.fillStyle = report.brand.muted;
    context.font = `800 13px ${FONT_FAMILY}`;
    context.fillText(label, PAGE_MARGIN + 34, y);
    context.fillStyle = report.brand.ink;
    context.font = `500 17px ${FONT_FAMILY}`;
    y = drawWrappedText(context, value, PAGE_MARGIN + 190, y, CONTENT_WIDTH - 224, 25) + 16;
  }
  fillRoundedRect(context, PAGE_MARGIN + 24, height + page.y - 62, CONTENT_WIDTH - 48, 42, 10, "#E7F3FF");
  context.fillStyle = report.brand.primary;
  context.font = `800 17px ${FONT_FAMILY}`;
  context.fillText(`RESULT  ${audit.result}`, PAGE_MARGIN + 44, height + page.y - 34);
  page.y += height + 24;
}

function fitText(
  context: CanvasRenderingContext2D,
  value: string,
  maxWidth: number,
  preferredSize = 16,
): void {
  let size = preferredSize;
  context.font = `600 ${size}px ${FONT_FAMILY}`;
  while (size > 11 && context.measureText(value).width > maxWidth) {
    size -= 1;
    context.font = `600 ${size}px ${FONT_FAMILY}`;
  }
}

const TABLE_COLUMNS = [
  ["Year", "year", 82, "left"],
  ["Opening", "opening", 174, "right"],
  ["Payments", "payments", 174, "right"],
  ["Principal", "principal", 168, "right"],
  ["Interest", "interest", 150, "right"],
  ["Fees", "fees", 140, "right"],
  ["Extra", "extra", 140, "right"],
  ["Balloon", "balloon", 140, "right"],
  ["Closing", "closing", 172, "right"],
] as const satisfies readonly (readonly [string, keyof ReportAnnualRow, number, CanvasTextAlign])[];

function drawTableHeader(page: CanvasPage, report: BrandedReport): void {
  const { context } = page;
  fillRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, 56, 12, report.brand.navy);
  let x = PAGE_MARGIN + 18;
  context.fillStyle = "#FFFFFF";
  context.font = `800 14px ${FONT_FAMILY}`;
  for (const [label, , width, align] of TABLE_COLUMNS) {
    context.textAlign = align;
    context.fillText(label.toUpperCase(), align === "right" ? x + width - 12 : x, page.y + 35);
    x += width;
  }
  context.textAlign = "left";
  page.y += 64;
}

function drawAnnualRow(page: CanvasPage, report: BrandedReport, row: ReportAnnualRow, alternate: boolean): void {
  const { context } = page;
  context.fillStyle = alternate ? report.brand.surface : "#F7F8FA";
  context.fillRect(PAGE_MARGIN, page.y, CONTENT_WIDTH, 54);
  let x = PAGE_MARGIN + 18;
  context.fillStyle = report.brand.ink;
  for (const [, key, width, align] of TABLE_COLUMNS) {
    const value = row[key];
    context.textAlign = align;
    fitText(context, value, width - 20);
    context.fillText(value, align === "right" ? x + width - 12 : x, page.y + 34);
    x += width;
  }
  context.textAlign = "left";
  page.y += 54;
}

function drawNotice(
  page: CanvasPage,
  report: BrandedReport,
  label: string,
  text: string,
): void {
  const { context } = page;
  context.font = `500 18px ${FONT_FAMILY}`;
  const lines = wrapText(context, text, CONTENT_WIDTH - 80);
  const height = 82 + lines.length * 28;
  fillRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, height, 18, "#E7F3FF");
  context.fillStyle = report.brand.primary;
  context.font = `800 14px ${FONT_FAMILY}`;
  context.fillText(label.toUpperCase(), PAGE_MARGIN + 34, page.y + 38);
  context.fillStyle = report.brand.ink;
  context.font = `500 18px ${FONT_FAMILY}`;
  drawWrappedText(context, text, PAGE_MARGIN + 34, page.y + 78, CONTENT_WIDTH - 68, 28);
  page.y += height + 24;
}

export async function renderBrandedReportPages(
  report: BrandedReport,
): Promise<readonly CanvasPage[]> {
  if (document.fonts) await document.fonts.ready;
  let logo: HTMLImageElement | null = null;
  try {
    logo = await loadImage(report.brand.logo);
  } catch {
    logo = null;
  }

  const pages: CanvasPage[] = [drawCoverPage(report, logo)];
  let current: CanvasPage;

  if (report.context.length > 0) {
    current = startDetailPage(
      pages,
      report,
      logo,
      "Estimate context",
      "Consultation and vehicle details",
      "Reference details supplied for this estimate. These details do not change the financial calculation.",
    );
    const contextGap = 18;
    const contextWidth = (CONTENT_WIDTH - contextGap) / 2;
    const contextHeight = 112;
    report.context.forEach((metric, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      drawMetric(
        current.context,
        report,
        metric,
        PAGE_MARGIN + column * (contextWidth + contextGap),
        current.y + row * (contextHeight + contextGap),
        contextWidth,
        contextHeight,
      );
    });
    current.y += Math.ceil(report.context.length / 2) * (contextHeight + contextGap) + 24;
    drawNotice(
      current,
      report,
      "Estimate status",
      "This document is an informational estimate, not a lender quotation, approval, or financing contract.",
    );
  }

  current = startDetailPage(
    pages,
    report,
    logo,
    "Calculation transparency",
    "How every result was calculated",
    "Formula, substituted values, intermediate steps, rounding methodology, and reconciled result.",
  );

  for (const audit of report.audits) {
    const height = auditHeight(current.context, audit);
    if (current.y + height > CONTENT_BOTTOM) {
      current = startDetailPage(
        pages,
        report,
        logo,
        "Calculation transparency",
        "Calculation breakdown - continued",
        "Each value is derived from the same deterministic financial-domain calculation.",
      );
    }
    drawAuditCard(current, report, audit);
  }
  if (current.y + 190 > CONTENT_BOTTOM) {
    current = startDetailPage(
      pages,
      report,
      logo,
      "Methodology",
      "Calculation assumptions",
      "Important boundaries for interpreting this estimate.",
    );
  }
  drawNotice(current, report, "Methodology note", report.methodologyNote);

  current = startDetailPage(
    pages,
    report,
    logo,
    "Amortization summary",
    report.annualSummary.length > 0 ? "Balance movement by year" : "Not applicable to this estimate",
    report.annualSummary.length > 0
      ? "Annual totals are aggregated directly from the reconciled monthly amortization schedule."
      : "Flat-rate estimates do not imply a reducing-balance amortization schedule.",
  );

  if (report.annualSummary.length > 0) {
    drawTableHeader(current, report);
    report.annualSummary.forEach((row, index) => {
      if (current.y + 54 > CONTENT_BOTTOM) {
        current = startDetailPage(
          pages,
          report,
          logo,
          "Amortization summary",
          "Annual summary - continued",
          "All amounts remain in the original financing currency.",
        );
        drawTableHeader(current, report);
      }
      drawAnnualRow(current, report, row, index % 2 === 0);
    });
  } else {
    drawNotice(current, report, "Schedule availability", "Switch to reducing-balance financing in Kotse to generate monthly and annual amortization schedules.");
  }

  if (current.y + 260 > CONTENT_BOTTOM) {
    current = startDetailPage(
      pages,
      report,
      logo,
      "Important information",
      "Estimate disclaimer",
      "Review the lender's final quotation and contractual terms before committing.",
    );
  }
  drawNotice(current, report, "Important disclaimer", report.disclaimer);

  pages.forEach((page, index) => drawFooter(page, report, index + 1, pages.length));
  return pages;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: "image/png" | "image/jpeg",
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Unable to encode the branded report.")),
      type,
      quality,
    );
  });
}

/**
 * iOS and iPadOS Safari refuse to rasterize a canvas larger than 16,777,216 pixels and hand
 * back an empty bitmap instead. A five-page report stacked into one image is 19.5M pixels, so
 * the export is split into as many images as needed to stay under the cap on every device.
 */
const MAX_CANVAS_AREA = 16_777_216;
const PAGE_SEPARATOR = 24;

export function maxPagesPerImage(): number {
  const perPage = PAGE_WIDTH * (PAGE_HEIGHT + PAGE_SEPARATOR);
  return Math.max(1, Math.floor(MAX_CANVAS_AREA / perPage));
}

export function chunkPagesForImageExport<T>(pages: readonly T[]): readonly (readonly T[])[] {
  const limit = maxPagesPerImage();
  const chunks: T[][] = [];
  for (let index = 0; index < pages.length; index += limit) {
    chunks.push(pages.slice(index, index + limit));
  }
  return chunks;
}

export async function renderCombinedReportImage(
  pages: readonly CanvasPage[],
  format: "png" | "jpeg",
): Promise<readonly Blob[]> {
  if (pages.length === 0) throw new Error("The report has no pages to export.");
  const chunks = chunkPagesForImageExport(pages);
  return Promise.all(chunks.map((chunk) => {
    const canvas = createCanvas(
      PAGE_WIDTH,
      chunk.length * PAGE_HEIGHT + (chunk.length - 1) * PAGE_SEPARATOR,
    );
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas rendering is not supported by this browser.");
    context.fillStyle = "#D8DADF";
    context.fillRect(0, 0, canvas.width, canvas.height);
    chunk.forEach((page, index) => {
      context.drawImage(page.canvas, 0, index * (PAGE_HEIGHT + PAGE_SEPARATOR));
    });
    return canvasToBlob(
      canvas,
      format === "png" ? "image/png" : "image/jpeg",
      format === "jpeg" ? 0.94 : undefined,
    );
  }));
}

function ascii(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function concatenate(chunks: readonly Uint8Array[]): Uint8Array {
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

function escapePdfText(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, "-").replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

/** Escapes a string for a PDF literal, keeping non-ASCII as octal so text stays searchable. */
function pdfLiteral(value: string): string {
  let out = "";
  for (const character of value) {
    const code = character.codePointAt(0) ?? 32;
    if (character === "\\" || character === "(" || character === ")") out += `\\${character}`;
    else if (code < 32 || code > 126) out += code < 256 ? `\\${code.toString(8).padStart(3, "0")}` : "?";
    else out += character;
  }
  return out;
}

/**
 * Emits the recorded strings as invisible text (render mode 3) positioned over the raster, so
 * the exported report is selectable, searchable, and readable by assistive technology.
 */
function textLayer(page: CanvasPage, scaleX: number, scaleY: number, pageHeightPt: number): string {
  if (page.drawnText.length === 0) return "";
  const lines = page.drawnText.map((item) => {
    const size = (item.size * scaleY).toFixed(2);
    const x = (item.x * scaleX).toFixed(2);
    // Canvas measures from the top with an alphabetic baseline; PDF measures from the bottom.
    const y = (pageHeightPt - item.y * scaleY).toFixed(2);
    return `BT /F1 ${size} Tf 3 Tr 1 0 0 1 ${x} ${y} Tm (${pdfLiteral(item.text)}) Tj ET`;
  });
  return `\n${lines.join("\n")}`;
}

export async function renderReportPdf(
  pages: readonly CanvasPage[],
  report: BrandedReport,
): Promise<Blob> {
  if (pages.length === 0) throw new Error("The report has no pages to export.");
  const jpegData = await Promise.all(
    pages.map(async (page) => new Uint8Array(
      await (await canvasToBlob(page.canvas, "image/jpeg", 0.95)).arrayBuffer(),
    )),
  );
  const fontObjectId = 3 + pages.length * 3;
  const infoObjectId = fontObjectId + 1;
  const objectCount = infoObjectId;
  const objects = new Map<number, readonly Uint8Array[]>();
  objects.set(1, [ascii("<< /Type /Catalog /Pages 2 0 R /Lang (en) >>")]);
  const pageIds = pages.map((_, index) => 3 + index * 3);
  objects.set(2, [ascii(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`)]);

  const PAGE_WIDTH_PT = 595.28;
  const PAGE_HEIGHT_PT = 841.89;
  objects.set(fontObjectId, [ascii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")]);
  pages.forEach((page, index) => {
    const pageId = pageIds[index];
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    const scaleX = PAGE_WIDTH_PT / page.canvas.width;
    const scaleY = PAGE_HEIGHT_PT / page.canvas.height;
    const content = ascii(
      `q\n${PAGE_WIDTH_PT} 0 0 ${PAGE_HEIGHT_PT} 0 0 cm\n/Im0 Do\nQ${textLayer(page, scaleX, scaleY, PAGE_HEIGHT_PT)}`,
    );
    objects.set(pageId, [ascii(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH_PT} ${PAGE_HEIGHT_PT}] /Resources << /XObject << /Im0 ${imageId} 0 R >> /Font << /F1 ${fontObjectId} 0 R >> >> /Contents ${contentId} 0 R >>`)]);
    objects.set(imageId, [
      ascii(`<< /Type /XObject /Subtype /Image /Width ${page.canvas.width} /Height ${page.canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegData[index].length} >>\nstream\n`),
      jpegData[index],
      ascii("\nendstream"),
    ]);
    objects.set(contentId, [
      ascii(`<< /Length ${content.length} >>\nstream\n`),
      content,
      ascii("\nendstream"),
    ]);
  });
  objects.set(infoObjectId, [ascii(`<< /Title (${escapePdfText(report.brand.productName)} - ${escapePdfText(report.title)}) /Author (${escapePdfText(report.brand.author)}) /Subject (${escapePdfText(report.calculationId)}) /Creator (${escapePdfText(report.brand.productName)}) /Producer (Kotse structured export engine) >>`)]);

  // The binary marker must be raw high bytes; routing it through TextEncoder would emit the
  // UTF-8 encoding of U+00FF instead and defeat the "this file is binary" signal.
  const chunks: Uint8Array[] = [
    concatenate([ascii("%PDF-1.4\n%"), new Uint8Array([0xff, 0xff, 0xff, 0xff]), ascii("\n")]),
  ];
  const offsets = new Array<number>(objectCount + 1).fill(0);
  let byteLength = chunks[0].length;
  for (let objectId = 1; objectId <= objectCount; objectId += 1) {
    const body = objects.get(objectId);
    if (!body) throw new Error(`Missing PDF object ${objectId}.`);
    offsets[objectId] = byteLength;
    const objectChunks = [ascii(`${objectId} 0 obj\n`), ...body, ascii("\nendobj\n")];
    chunks.push(...objectChunks);
    byteLength += objectChunks.reduce((total, chunk) => total + chunk.length, 0);
  }
  const xrefOffset = byteLength;
  const xref = [
    `xref\n0 ${objectCount + 1}\n`,
    "0000000000 65535 f \n",
    ...offsets.slice(1).map((offset) => `${offset.toString().padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R /Info ${infoObjectId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  ].join("");
  chunks.push(ascii(xref));
  const pdfBytes = concatenate(chunks);
  return new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
}
