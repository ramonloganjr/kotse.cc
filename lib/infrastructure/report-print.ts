import type { BrandedReport, ReportMetric } from "./report-model";

function appendTextElement<K extends keyof HTMLElementTagNameMap>(
  document: Document,
  parent: ParentNode,
  tag: K,
  className: string,
  text: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function appendMetric(
  document: Document,
  parent: ParentNode,
  metric: ReportMetric,
): void {
  const card = document.createElement("div");
  card.className = `metric${metric.emphasis ? " emphasis" : ""}`;
  appendTextElement(document, card, "span", "metric-label", metric.label);
  appendTextElement(document, card, "strong", "metric-value", metric.value);
  parent.append(card);
}

function appendSectionHeading(
  document: Document,
  parent: ParentNode,
  overline: string,
  title: string,
  description?: string,
): void {
  appendTextElement(document, parent, "p", "overline", overline);
  appendTextElement(document, parent, "h2", "section-title", title);
  if (description) appendTextElement(document, parent, "p", "section-description", description);
}

function appendHeader(document: Document, parent: ParentNode, report: BrandedReport): void {
  const header = document.createElement("header");
  const logo = document.createElement("img");
  logo.src = new URL(report.brand.logo, window.location.origin).toString();
  logo.alt = "Kotse";
  header.append(logo);
  const identity = document.createElement("div");
  identity.className = "identity";
  appendTextElement(document, identity, "strong", "", report.title);
  appendTextElement(document, identity, "span", "", report.brand.descriptor);
  header.append(identity);
  appendTextElement(document, header, "span", "estimate-status", report.status);
  parent.append(header);
}

function appendSummary(document: Document, parent: ParentNode, report: BrandedReport): void {
  const hero = document.createElement("section");
  hero.className = "payment-hero";
  appendTextElement(document, hero, "span", "hero-label", "Estimated monthly payment");
  appendTextElement(document, hero, "strong", "hero-value", report.monthlyPayment);
  appendTextElement(document, hero, "p", "hero-note", report.monthlyPaymentNote);
  parent.append(hero);

  const metadata = document.createElement("dl");
  metadata.className = "metadata";
  for (const [label, value] of [
    ["Calculation ID", report.calculationId],
    ["Generated", report.generatedAt],
    ["Financing currency", report.currency],
  ] as const) {
    const item = document.createElement("div");
    appendTextElement(document, item, "dt", "", label);
    appendTextElement(document, item, "dd", "", value);
    metadata.append(item);
  }
  parent.append(metadata);

  if (report.context.length > 0) {
    const context = document.createElement("section");
    context.className = "estimate-context";
    appendSectionHeading(
      document,
      context,
      "Estimate context",
      "Consultation and vehicle details",
      "Reference details supplied for this estimate. These details do not change the financial calculation.",
    );
    const contextGrid = document.createElement("div");
    contextGrid.className = "metric-grid context-grid";
    report.context.forEach((metric) => appendMetric(document, contextGrid, metric));
    context.append(contextGrid);
    parent.append(context);
  }

  const terms = document.createElement("section");
  appendSectionHeading(document, terms, "Financing terms", "The numbers behind your estimate");
  const termsGrid = document.createElement("div");
  termsGrid.className = "metric-grid terms-grid";
  report.terms.forEach((metric) => appendMetric(document, termsGrid, metric));
  terms.append(termsGrid);
  parent.append(terms);

  const costs = document.createElement("section");
  appendSectionHeading(document, costs, "Cost summary", "Your modeled financing cash flow");
  const costsGrid = document.createElement("div");
  costsGrid.className = "metric-grid cost-grid";
  report.costs.forEach((metric) => appendMetric(document, costsGrid, metric));
  costs.append(costsGrid);
  parent.append(costs);

  const allocation = document.createElement("section");
  allocation.className = "allocation";
  appendSectionHeading(document, allocation, "Cost allocation", "Principal vs. interest");
  const bar = document.createElement("div");
  bar.className = "allocation-bar";
  const principal = document.createElement("span");
  principal.style.width = `${report.allocation.principalPercent}%`;
  bar.append(principal);
  allocation.append(bar);
  const legend = document.createElement("div");
  legend.className = "allocation-legend";
  appendTextElement(document, legend, "span", "", `Principal ${report.allocation.principal} (${report.allocation.principalPercent.toFixed(1)}%)`);
  appendTextElement(document, legend, "span", "", `Interest ${report.allocation.interest}`);
  allocation.append(legend);
  parent.append(allocation);
}

function appendBreakdown(document: Document, parent: ParentNode, report: BrandedReport): void {
  const section = document.createElement("section");
  section.className = "page-section breakdown";
  appendSectionHeading(
    document,
    section,
    "Calculation transparency",
    "How every result was calculated",
    "Formula, substituted values, intermediate steps, rounding methodology, and reconciled result.",
  );
  for (const audit of report.audits) {
    const article = document.createElement("article");
    article.className = "audit-card";
    appendTextElement(document, article, "h3", "", audit.title);
    appendTextElement(document, article, "span", "detail-label", "Formula");
    appendTextElement(document, article, "p", "formula", audit.formula);
    const rows = [
      ["Substituted values", audit.substituted],
      ...audit.intermediate.map((value) => ["Intermediate", value] as const),
      ["Rounding", audit.rounding],
    ] as const;
    const details = document.createElement("dl");
    for (const [label, value] of rows) {
      const row = document.createElement("div");
      appendTextElement(document, row, "dt", "", label);
      appendTextElement(document, row, "dd", "", value);
      details.append(row);
    }
    article.append(details);
    appendTextElement(document, article, "strong", "audit-result", `Result  ${audit.result}`);
    section.append(article);
  }
  const methodology = document.createElement("aside");
  methodology.className = "notice";
  appendTextElement(document, methodology, "strong", "", "Methodology note");
  appendTextElement(document, methodology, "p", "", report.methodologyNote);
  section.append(methodology);
  parent.append(section);
}

function appendAmortization(document: Document, parent: ParentNode, report: BrandedReport): void {
  const section = document.createElement("section");
  section.className = "page-section amortization";
  appendSectionHeading(
    document,
    section,
    "Amortization summary",
    report.annualSummary.length > 0 ? "Balance movement by year" : "Not applicable to this estimate",
    report.annualSummary.length > 0
      ? "Annual totals are aggregated from the reconciled monthly schedule."
      : "Flat-rate estimates do not imply a reducing-balance amortization schedule.",
  );
  if (report.annualSummary.length > 0) {
    const wrapper = document.createElement("div");
    wrapper.className = "table-wrapper";
    const table = document.createElement("table");
    const head = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["Year", "Opening", "Payments", "Principal", "Interest", "Fees", "Extra", "Balloon", "Closing"].forEach((label) => {
      appendTextElement(document, headRow, "th", "", label);
    });
    head.append(headRow);
    table.append(head);
    const body = document.createElement("tbody");
    report.annualSummary.forEach((row) => {
      const tableRow = document.createElement("tr");
      [row.year, row.opening, row.payments, row.principal, row.interest, row.fees, row.extra, row.balloon, row.closing].forEach((value) => {
        appendTextElement(document, tableRow, "td", "", value);
      });
      body.append(tableRow);
    });
    table.append(body);
    wrapper.append(table);
    section.append(wrapper);
  }
  const disclaimer = document.createElement("aside");
  disclaimer.className = "notice disclaimer";
  appendTextElement(document, disclaimer, "strong", "", "Important disclaimer");
  appendTextElement(document, disclaimer, "p", "", report.disclaimer);
  section.append(disclaimer);
  parent.append(section);
}

const PRINT_STYLES = `
  :root{color-scheme:light}
  *{box-sizing:border-box}
  body{margin:0;background:#f0f2f5;color:#050505;font-family:"Roboto Variable",Roboto,Arial,sans-serif;font-size:10pt;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .report{width:210mm;margin:10mm auto;background:#fff;box-shadow:0 8px 32px rgba(0,0,0,.14)}
  .report-content{padding:14mm}
  header{height:24mm;padding:7mm 14mm;display:flex;align-items:center;gap:7mm;border-bottom:1.2mm solid #0165e1}
  header img{width:43mm;height:auto}.identity{display:flex;flex-direction:column;gap:1mm}.identity strong{font-size:12pt}.identity span{color:#65676b;font-size:8.5pt}
  .estimate-status{margin-left:auto;padding:2mm 3mm;border-radius:4mm;background:#e7f5e9;color:#2e7d32;font-size:7.5pt;font-weight:800;letter-spacing:.25pt}
  .payment-hero{padding:10mm;border-radius:5mm;background:#0165e1;color:#fff}.hero-label,.overline,.metric-label,.detail-label{display:block;font-size:7.5pt;font-weight:800;letter-spacing:.65pt;text-transform:uppercase}.hero-label{color:#e7f3ff}.hero-value{display:block;margin:3mm 0 2mm;font-size:32pt;line-height:1}.hero-note{margin:0;color:#e7f3ff}
  .metadata{margin:7mm 0;display:grid;grid-template-columns:repeat(3,1fr);border-radius:3mm;background:#f0f2f5}.metadata div{padding:4mm;border-right:.3mm solid #ced0d4}.metadata div:last-child{border:0}.metadata dt{color:#65676b;font-size:7pt;font-weight:800;text-transform:uppercase}.metadata dd{margin:1.5mm 0 0;font-weight:700;overflow-wrap:anywhere}
  section{margin-top:8mm}.overline{margin:0 0 1mm;color:#0165e1}.section-title{margin:0;font-size:20pt;line-height:1.1}.section-description{margin:2mm 0 0;color:#65676b}
  .metric-grid{margin-top:5mm;display:grid;gap:3mm}.terms-grid,.context-grid{grid-template-columns:repeat(2,1fr)}.cost-grid{grid-template-columns:repeat(3,1fr)}
  .metric{min-height:21mm;padding:4mm;border:.3mm solid #ced0d4;border-radius:3mm;break-inside:avoid}.metric-label{color:#65676b}.metric-value{display:block;margin-top:2mm;font-size:12pt;overflow-wrap:anywhere}.metric.emphasis{border-color:#0165e1;background:#0165e1;color:#fff}.metric.emphasis .metric-label{color:#e7f3ff}
  .allocation-bar{height:5mm;margin-top:4mm;border-radius:3mm;background:#e4e6eb;overflow:hidden}.allocation-bar span{display:block;height:100%;border-radius:inherit;background:#0165e1}.allocation-legend{margin-top:2mm;display:flex;justify-content:space-between;font-weight:600}
  .page-section{break-before:page;padding-top:2mm}.audit-card{margin-top:5mm;padding:6mm;border:.3mm solid #ced0d4;border-left:1.5mm solid #0165e1;border-radius:3mm;break-inside:avoid}.audit-card h3{margin:0 0 4mm;font-size:15pt}.detail-label{color:#0165e1}.formula{font-size:11pt;font-weight:700}.audit-card dl{margin:4mm 0}.audit-card dl div{display:grid;grid-template-columns:34mm 1fr;gap:4mm;padding:2mm 0;border-top:.2mm solid #e4e6eb}.audit-card dt{color:#65676b;font-size:7pt;font-weight:800;text-transform:uppercase}.audit-card dd{margin:0}.audit-result{display:block;padding:3mm;border-radius:2mm;background:#e7f3ff;color:#0165e1}
  .notice{margin-top:6mm;padding:5mm;border-radius:3mm;background:#e7f3ff;break-inside:avoid}.notice strong{color:#0165e1;text-transform:uppercase}.notice p{margin:2mm 0 0}.disclaimer{background:#f0f2f5}.disclaimer strong{color:#050505}
  .table-wrapper{margin-top:5mm;overflow:hidden;border:.3mm solid #ced0d4;border-radius:3mm}table{width:100%;border-collapse:collapse;font-size:6.6pt;font-variant-numeric:tabular-nums}thead{display:table-header-group}th{padding:2.4mm 1.2mm;background:#0f2235;color:#fff;text-align:right;text-transform:uppercase}td{padding:2.2mm 1.2mm;border-bottom:.2mm solid #e4e6eb;text-align:right}th:first-child,td:first-child{text-align:left}tbody tr:nth-child(even){background:#f7f8fa}
  .report-footer{padding:6mm 14mm;border-top:.3mm solid #ced0d4;display:flex;justify-content:space-between;color:#65676b;font-size:7.5pt}.report-footer strong{color:#0165e1}
  @page{size:A4;margin:10mm}
  @media print{body{background:#fff}.report{width:auto;margin:0;box-shadow:none}.report-content{padding:4mm 0 0}header{padding-left:0;padding-right:0}.report-footer{padding-left:0;padding-right:0}}
`;

export function printBrandedReport(report: BrandedReport): void {
  const popup = window.open("", "_blank");
  if (!popup) throw new Error("Allow pop-ups to open the print-ready report.");
  popup.opener = null;
  const target = popup.document;
  target.title = `${report.calculationId} - ${report.brand.productName}`;
  target.documentElement.lang = "en";
  // The saved or printed report carries the same author of record as the site metadata.
  const authorMeta = target.createElement("meta");
  authorMeta.name = "author";
  authorMeta.content = report.brand.author;
  target.head.append(authorMeta);

  document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]').forEach((source) => {
    const link = target.createElement("link");
    link.rel = "stylesheet";
    link.href = source.href;
    target.head.append(link);
  });
  const style = target.createElement("style");
  style.textContent = PRINT_STYLES;
  target.head.append(style);

  const reportElement = target.createElement("main");
  reportElement.className = "report";
  appendHeader(target, reportElement, report);
  const content = target.createElement("div");
  content.className = "report-content";
  appendSummary(target, content, report);
  appendBreakdown(target, content, report);
  appendAmortization(target, content, report);
  reportElement.append(content);
  const footer = target.createElement("footer");
  footer.className = "report-footer";
  appendTextElement(target, footer, "strong", "", report.brand.productName);
  appendTextElement(target, footer, "span", "", `${report.calculationId}  |  ${report.generatedAt}`);
  reportElement.append(footer);
  target.body.replaceChildren(reportElement);

  const logo = target.querySelector("img");
  Promise.all([
    target.fonts?.ready ?? Promise.resolve(),
    logo?.decode().catch(() => undefined) ?? Promise.resolve(),
  ]).finally(() => {
    popup.focus();
    popup.print();
  });
}
