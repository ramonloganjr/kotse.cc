import { PRODUCT_CONFIG } from "../config/product";
import type { FormulaAudit, LoanCalculation } from "../domain/loan";
import { formatMoney } from "../domain/money";
import { formatScaledPercentage } from "../domain/rate";
import {
  FINANCING_WORKSPACE_PROFILES,
  createEmptyFinancingWorkspace,
  formatWorkspaceVehicle,
  hasWorkspaceContext,
  type FinancingWorkspaceDraft,
} from "../application/financing-workspace";

export const REPORT_BRAND = {
  productName: "Car Loan Finance Estimator",
  author: PRODUCT_CONFIG.developer.name,
  descriptor: "Transparent financing estimate",
  primary: "#0165E1",
  secondary: "#17A9FD",
  ink: "#050505",
  muted: "#65676B",
  canvas: "#F0F2F5",
  surface: "#FFFFFF",
  border: "#CED0D4",
  navy: "#0F2235",
  success: "#2E7D32",
  logo: "/kotse-logo-light-background.svg",
} as const;

export const DISCLAIMER = "Car Loan Finance Estimator provides estimates for informational and comparison purposes only. Actual financing rates, APR, fees, insurance, repayment amounts, early-settlement charges, and approval conditions may vary by bank, lender, dealership, jurisdiction, and borrower eligibility. Always verify the final quotation and contractual terms with the financing institution.";

export interface ReportMetric {
  readonly label: string;
  readonly value: string;
  readonly emphasis?: boolean;
}

export interface ReportAudit {
  readonly title: string;
  readonly formula: string;
  readonly substituted: string;
  readonly intermediate: readonly string[];
  readonly rounding: string;
  readonly result: string;
}

export interface ReportAnnualRow {
  readonly year: string;
  readonly opening: string;
  readonly payments: string;
  readonly principal: string;
  readonly interest: string;
  readonly fees: string;
  readonly extra: string;
  readonly balloon: string;
  readonly closing: string;
}

export interface BrandedReport {
  readonly brand: typeof REPORT_BRAND;
  readonly title: string;
  readonly status: string;
  readonly calculationId: string;
  readonly generatedAt: string;
  readonly currency: string;
  readonly audience: string;
  readonly monthlyPayment: string;
  readonly monthlyPaymentNote: string;
  readonly context: readonly ReportMetric[];
  readonly terms: readonly ReportMetric[];
  readonly costs: readonly ReportMetric[];
  readonly allocation: {
    readonly principal: string;
    readonly interest: string;
    readonly principalPercent: number;
  };
  readonly audits: readonly ReportAudit[];
  readonly annualSummary: readonly ReportAnnualRow[];
  readonly methodologyNote: string;
  readonly disclaimer: string;
}

function mapAudit(audit: FormulaAudit): ReportAudit {
  return {
    title: audit.title,
    formula: audit.formula,
    substituted: audit.substituted,
    intermediate: audit.intermediate,
    rounding: audit.rounding,
    result: audit.result,
  };
}

export function buildBrandedReport(
  calculation: LoanCalculation,
  workspace: FinancingWorkspaceDraft = createEmptyFinancingWorkspace(),
): BrandedReport {
  const { terms } = calculation;
  const profile = FINANCING_WORKSPACE_PROFILES[workspace.audience];
  const hasMonthlyAdditions =
    calculation.monthlyFees.minor > 0n || terms.additionalMonthlyPayment.minor > 0n;
  const allocationTotal = calculation.principal.minor + calculation.totalInterest.minor;
  const principalPercent = allocationTotal === 0n
    ? 100
    : Number((calculation.principal.minor * 10_000n) / allocationTotal) / 100;
  const effectiveRate = calculation.effectiveAnnualRateScaled === null
    ? "Not inferred from flat rate"
    : `${formatScaledPercentage(calculation.effectiveAnnualRateScaled)} - fees excluded`;
  const context = profile.professional || hasWorkspaceContext(workspace)
    ? [
        { label: "Use case", value: profile.label },
        ...(workspace.customerReference
          ? [{ label: "Customer reference", value: workspace.customerReference }]
          : []),
        ...(formatWorkspaceVehicle(workspace)
          ? [{ label: "Vehicle", value: formatWorkspaceVehicle(workspace) }]
          : []),
        ...(workspace.stockReference
          ? [{ label: "Stock / listing reference", value: workspace.stockReference }]
          : []),
        ...(workspace.organizationName
          ? [{ label: "Organization", value: workspace.organizationName }]
          : []),
        ...(workspace.preparedBy
          ? [{ label: "Prepared by", value: workspace.preparedBy }]
          : []),
        ...(workspace.market ? [{ label: "Market / country", value: workspace.market }] : []),
        ...(workspace.estimateReference
          ? [{ label: "Estimate reference", value: workspace.estimateReference }]
          : []),
      ]
    : [];

  return {
    brand: REPORT_BRAND,
    title: profile.reportTitle,
    status: "ESTIMATE - NOT A LENDER QUOTATION",
    calculationId: calculation.id,
    generatedAt: new Intl.DateTimeFormat("en-AE", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(calculation.calculatedAt)),
    currency: terms.currency,
    audience: profile.label,
    monthlyPayment: formatMoney(
      hasMonthlyAdditions ? calculation.estimatedMonthlyOutflow : calculation.monthlyInstallment,
    ),
    monthlyPaymentNote: hasMonthlyAdditions
      ? "Estimated regular outflow including modeled monthly fees and planned extra payment"
      : "Estimated regular monthly installment",
    context,
    terms: [
      { label: "Vehicle price", value: formatMoney(terms.vehiclePrice) },
      { label: "Down payment", value: formatMoney(calculation.downPaymentAmount) },
      { label: "Amount financed", value: formatMoney(calculation.principal), emphasis: true },
      {
        label: "Interest method",
        value: terms.interestMethod === "flat" ? "Flat annual rate" : "Monthly reducing balance",
      },
      { label: "Nominal annual rate", value: terms.annualRate.format() },
      { label: "Duration", value: `${terms.termMonths} months` },
      { label: "Regular installment", value: formatMoney(calculation.monthlyInstallment) },
      { label: "Final scheduled installment", value: formatMoney(calculation.finalInstallment) },
      { label: "Balloon / final payment", value: formatMoney(terms.balloonPayment) },
      { label: "Effective annual rate", value: effectiveRate },
    ],
    costs: [
      { label: "Cash required upfront", value: formatMoney(calculation.cashRequiredUpfront) },
      { label: "Total interest", value: formatMoney(calculation.totalInterest) },
      { label: "All configured fees", value: formatMoney(calculation.totalFees) },
      { label: "Recurring fees over payoff", value: formatMoney(calculation.recurringFeesTotal) },
      { label: "Effective financing cost", value: formatMoney(calculation.effectiveFinancingCost) },
      { label: "Total loan repayment", value: formatMoney(calculation.totalRepayment), emphasis: true },
    ],
    allocation: {
      principal: formatMoney(calculation.principal),
      interest: formatMoney(calculation.totalInterest),
      principalPercent,
    },
    audits: calculation.audits.map(mapAudit),
    annualSummary: calculation.annualSummary.map((row) => ({
      year: `Year ${row.year}`,
      opening: formatMoney(row.openingBalance),
      payments: formatMoney(row.payments),
      principal: formatMoney(row.principal),
      interest: formatMoney(row.interest),
      fees: formatMoney(row.fees),
      extra: formatMoney(row.extraPayments),
      balloon: formatMoney(row.balloonPayments),
      closing: formatMoney(row.closingBalance),
    })),
    methodologyNote: terms.interestMethod === "reducing"
      ? "Monthly-period model using twelve equal periodic rates per nominal year. Daily accrual, lender-specific day-count conventions, and regulatory APR/APRC are not modeled."
      : "Flat interest is calculated on the original amount financed for the full term. The flat rate is not converted to or presented as APR.",
    disclaimer: DISCLAIMER,
  };
}
