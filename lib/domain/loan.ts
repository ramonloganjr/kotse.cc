import type { CurrencyCode } from "./currency";
import type { Money } from "./money";
import type { AnnualRate } from "./rate";

export type InterestMethod = "flat" | "reducing";
export type FeeTreatment = "financed" | "upfront" | "monthly";

export interface LoanFee {
  readonly id: string;
  readonly name: string;
  readonly amount: Money;
  readonly treatment: FeeTreatment;
}

export type DownPayment =
  | { readonly type: "fixed"; readonly amount: Money }
  | { readonly type: "percentage"; readonly percentageScaled: bigint };

export interface LoanTerms {
  readonly currency: CurrencyCode;
  readonly vehiclePrice: Money;
  readonly downPayment: DownPayment;
  readonly annualRate: AnnualRate;
  readonly termMonths: number;
  readonly interestMethod: InterestMethod;
  readonly fees: readonly LoanFee[];
  readonly balloonPayment: Money;
  readonly additionalMonthlyPayment: Money;
}

export interface FormulaAudit {
  readonly title: string;
  readonly formula: string;
  readonly substituted: string;
  readonly intermediate: readonly string[];
  readonly rounding: string;
  readonly result: string;
}

export interface AmortizationRow {
  readonly paymentNumber: number;
  readonly openingBalance: Money;
  readonly scheduledPayment: Money;
  readonly principal: Money;
  readonly interest: Money;
  readonly fees: Money;
  readonly extraPayment: Money;
  readonly balloonPayment: Money;
  readonly closingBalance: Money;
}

export interface AnnualSummaryRow {
  readonly year: number;
  readonly openingBalance: Money;
  readonly payments: Money;
  readonly principal: Money;
  readonly interest: Money;
  readonly fees: Money;
  readonly extraPayments: Money;
  readonly balloonPayments: Money;
  readonly closingBalance: Money;
}

export interface LoanCalculation {
  readonly id: string;
  readonly calculatedAt: string;
  readonly terms: LoanTerms;
  readonly downPaymentAmount: Money;
  readonly basePrincipal: Money;
  readonly financedFees: Money;
  readonly upfrontFees: Money;
  readonly monthlyFees: Money;
  readonly principal: Money;
  readonly monthlyInstallment: Money;
  readonly finalInstallment: Money;
  readonly estimatedMonthlyOutflow: Money;
  readonly totalInterest: Money;
  readonly recurringFeesTotal: Money;
  readonly totalFees: Money;
  readonly totalRepayment: Money;
  readonly cashRequiredUpfront: Money;
  readonly effectiveFinancingCost: Money;
  readonly effectiveAnnualRateScaled: bigint | null;
  readonly loanToValueScaled: bigint;
  readonly schedule: readonly AmortizationRow[];
  readonly annualSummary: readonly AnnualSummaryRow[];
  readonly audits: readonly FormulaAudit[];
}

export interface TermComparison {
  readonly termMonths: number;
  readonly monthlyInstallment: Money;
  readonly totalInterest: Money;
  readonly totalRepayment: Money;
  readonly annualInterestImpact: Money;
  readonly differenceFromShortest: Money;
  readonly differenceFromSelected: Money;
  readonly effectiveFinancingCost: Money;
}
