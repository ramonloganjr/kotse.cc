import { generateAmortizationSchedule, amortizedPayment, summarizeAnnually } from "./amortization";
import { currencyMinorFactor } from "./currency";
import type { FormulaAudit, LoanCalculation, LoanTerms } from "./loan";
import { formatMoney, MAX_MAJOR_AMOUNT, Money, roundDivide, sumMoney } from "./money";
import { formatScaledPercentage, RATE_SCALE } from "./rate";
import { DEFAULT_DISPLAY_LOCALE } from "../i18n/locale";

const ROUNDING_DESCRIPTION =
  "All monetary values use integer minor units and round half-up to the currency’s ISO 4217 precision at each required payment boundary.";

function calculationId(): string {
  const random = crypto.getRandomValues(new Uint32Array(2));
  return `KOTSE-${Date.now().toString(36).toUpperCase()}-${random[0].toString(36).toUpperCase()}${random[1].toString(36).toUpperCase()}`;
}

function ceilDivide(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) throw new RangeError("The divisor must be greater than zero.");
  return (numerator + denominator - 1n) / denominator;
}

function resolveDownPayment(terms: LoanTerms): Money {
  if (terms.downPayment.type === "fixed") return terms.downPayment.amount;
  return terms.vehiclePrice.multiplyRatio(
    terms.downPayment.percentageScaled,
    RATE_SCALE,
  );
}

function reconciledLevelInstallment(
  amountAcrossInstallments: Money,
  installmentCount: number,
): { readonly regular: Money; readonly final: Money } {
  const periods = BigInt(installmentCount);
  let regularMinor = roundDivide(amountAcrossInstallments.minor, periods);
  let finalMinor =
    amountAcrossInstallments.minor - regularMinor * BigInt(installmentCount - 1);
  if (finalMinor < 0n) {
    regularMinor = roundDivide(amountAcrossInstallments.minor, periods, "down");
    finalMinor =
      amountAcrossInstallments.minor - regularMinor * BigInt(installmentCount - 1);
  }
  return {
    regular: Money.fromMinor(regularMinor, amountAcrossInstallments.currency),
    final: Money.fromMinor(finalMinor, amountAcrossInstallments.currency),
  };
}

export interface CalculationOptions {
  /** Locale for the human-readable audit strings. Does not affect any computed value. */
  readonly locale?: string;
}

export function calculateLoan(
  terms: LoanTerms,
  options: CalculationOptions = {},
): LoanCalculation {
  const locale = options.locale ?? DEFAULT_DISPLAY_LOCALE;
  const money = (amount: Money) => formatMoney(amount, locale);
  const currency = terms.currency;
  const fixedDownPayment = terms.downPayment.type === "fixed" ? terms.downPayment.amount : null;
  const monetaryInputs = [
    terms.vehiclePrice,
    terms.balloonPayment,
    terms.additionalMonthlyPayment,
    ...(fixedDownPayment ? [fixedDownPayment] : []),
  ];
  if (monetaryInputs.some((amount) => amount.currency !== currency)) {
    throw new Error("Every monetary value must use the selected currency.");
  }
  const maximumMinor = MAX_MAJOR_AMOUNT * currencyMinorFactor(currency);
  if (monetaryInputs.some((amount) => amount.minor > maximumMinor)) {
    throw new Error("Monetary values must not exceed 1 trillion major currency units.");
  }
  if (terms.vehiclePrice.minor <= 0n) throw new Error("Vehicle price must be greater than zero.");
  if (terms.balloonPayment.isNegative()) throw new Error("Balloon payment cannot be negative.");
  if (terms.additionalMonthlyPayment.isNegative()) {
    throw new Error("Additional monthly payment cannot be negative.");
  }
  if (!Number.isSafeInteger(terms.termMonths) || terms.termMonths < 1 || terms.termMonths > 360) {
    throw new Error("Loan duration must be between 1 and 360 months.");
  }
  if (terms.interestMethod !== "flat" && terms.interestMethod !== "reducing") {
    throw new Error("Interest method must be flat or reducing balance.");
  }
  if (terms.annualRate.scaled < 0n || terms.annualRate.scaled > RATE_SCALE) {
    throw new Error("Annual interest rate must be between 0% and 100%.");
  }
  if (terms.downPayment.type === "percentage" &&
      (terms.downPayment.percentageScaled < 0n || terms.downPayment.percentageScaled > RATE_SCALE)) {
    throw new Error("Down payment percentage must be between 0% and 100%.");
  }
  if (terms.fees.length > 50) throw new Error("No more than 50 fees may be configured.");
  const downPaymentAmount = resolveDownPayment(terms);
  if (downPaymentAmount.isNegative() || downPaymentAmount.minor > terms.vehiclePrice.minor) {
    throw new Error("Down payment cannot exceed the vehicle price.");
  }
  const feeNames = new Set<string>();
  for (const fee of terms.fees) {
    if (fee.amount.currency !== currency || fee.amount.isNegative() || fee.amount.minor > maximumMinor) {
      throw new Error("Fees must be non-negative and use the selected currency.");
    }
    if (fee.treatment !== "financed" && fee.treatment !== "upfront" && fee.treatment !== "monthly") {
      throw new Error("Fee treatment must be financed, upfront, or monthly.");
    }
    const normalizedName = fee.name.trim().toLocaleLowerCase();
    if (!normalizedName || fee.name.length > 60) throw new Error("Every fee needs a valid name.");
    if (feeNames.has(normalizedName)) throw new Error("Fee names must be unique.");
    feeNames.add(normalizedName);
  }

  const basePrincipal = terms.vehiclePrice.subtract(downPaymentAmount);
  const financedFees = sumMoney(
    terms.fees.filter((fee) => fee.treatment === "financed").map((fee) => fee.amount),
    currency,
  );
  const upfrontFees = sumMoney(
    terms.fees.filter((fee) => fee.treatment === "upfront").map((fee) => fee.amount),
    currency,
  );
  const monthlyFees = sumMoney(
    terms.fees.filter((fee) => fee.treatment === "monthly").map((fee) => fee.amount),
    currency,
  );
  const principal = basePrincipal.add(financedFees);
  if (principal.minor > maximumMinor) {
    throw new Error("Amount financed must not exceed 1 trillion major currency units.");
  }
  if (terms.balloonPayment.minor > principal.minor) {
    throw new Error("Balloon payment cannot exceed the amount financed.");
  }

  const audits: FormulaAudit[] = [
    {
      title: "Amount financed",
      formula: "Principal = Vehicle price − Down payment + Financed fees",
      substituted: `${money(terms.vehiclePrice)} − ${money(downPaymentAmount)} + ${money(financedFees)}`,
      intermediate: [
        `Base principal = ${money(basePrincipal)}`,
        `Financed fees = ${money(financedFees)}`,
      ],
      rounding: ROUNDING_DESCRIPTION,
      result: money(principal),
    },
  ];

  let monthlyInstallment: Money;
  let finalInstallment: Money;
  let schedule = [] as ReturnType<typeof generateAmortizationSchedule>;
  let totalInterest: Money;
  let totalRepayment: Money;
  let repaymentPeriods = terms.termMonths;

  if (terms.interestMethod === "flat") {
    const interestNumerator =
      principal.minor * terms.annualRate.scaled * BigInt(terms.termMonths);
    const interestDenominator = RATE_SCALE * 12n;
    totalInterest = Money.fromMinor(
      roundDivide(interestNumerator, interestDenominator),
      currency,
    );
    const installmentPool = principal
      .add(totalInterest)
      .subtract(terms.balloonPayment);
    const reconciledInstallment = reconciledLevelInstallment(
      installmentPool,
      terms.termMonths,
    );
    monthlyInstallment = reconciledInstallment.regular;
    finalInstallment = reconciledInstallment.final;
    // Flat interest is contractually fixed for the whole term, so an extra payment cannot
    // reduce it. What it does do is clear the installment pool sooner, which ends the
    // recurring monthly fees earlier. Modeling that keeps the headline outflow, the payment
    // count, and the totals describing the same loan.
    if (terms.additionalMonthlyPayment.minor > 0n && installmentPool.minor > 0n) {
      const periodicPayment = monthlyInstallment.minor + terms.additionalMonthlyPayment.minor;
      if (periodicPayment > 0n) {
        const requiredPeriods = ceilDivide(installmentPool.minor, periodicPayment);
        repaymentPeriods = Math.min(
          terms.termMonths,
          Math.max(1, Number(requiredPeriods)),
        );
        finalInstallment = Money.fromMinor(
          installmentPool.minor - periodicPayment * BigInt(repaymentPeriods - 1),
          currency,
        );
      }
    }
    totalRepayment = principal.add(totalInterest).add(
      monthlyFees.multiplyRatio(BigInt(repaymentPeriods), 1n),
    );
    audits.push(
      {
        title: "Total flat-rate interest",
        formula: "Interest = Principal × Annual flat rate × Term in years",
        substituted: `${money(principal)} × ${terms.annualRate.format(locale)} × ${terms.termMonths} ÷ 12`,
        intermediate: [
          `Term = ${terms.termMonths} months (${terms.termMonths} ÷ 12 years)`,
          "Flat interest is fixed for the contractual term. Extra payments shorten the payoff but do not reduce it.",
        ],
        rounding: ROUNDING_DESCRIPTION,
        result: money(totalInterest),
      },
      {
        title: "Monthly installment",
        formula: "Payment = (Principal + Total interest − Balloon) ÷ Number of months",
        substituted: `(${money(principal)} + ${money(totalInterest)} − ${money(terms.balloonPayment)}) ÷ ${terms.termMonths}`,
        intermediate: [
          `Regular installment = ${money(monthlyInstallment)}`,
          ...(terms.additionalMonthlyPayment.minor > 0n
            ? [
                `Planned extra payment = ${money(terms.additionalMonthlyPayment)} per month`,
                `Modeled payments to payoff = ${repaymentPeriods} of ${terms.termMonths} scheduled`,
              ]
            : []),
          `Rounding-adjusted final installment = ${money(finalInstallment)}`,
          `Contractual balloon due separately at maturity = ${money(terms.balloonPayment)}`,
        ],
        rounding: ROUNDING_DESCRIPTION,
        result: money(monthlyInstallment),
      },
    );
  } else {
    monthlyInstallment = amortizedPayment(
      principal,
      terms.annualRate,
      terms.termMonths,
      terms.balloonPayment,
    );
    schedule = generateAmortizationSchedule({
      principal,
      annualRate: terms.annualRate,
      termMonths: terms.termMonths,
      scheduledPayment: monthlyInstallment,
      monthlyFee: monthlyFees,
      additionalMonthlyPayment: terms.additionalMonthlyPayment,
      balloonPayment: terms.balloonPayment,
    });
    totalInterest = sumMoney(schedule.map((row) => row.interest), currency);
    repaymentPeriods = schedule.length;
    finalInstallment = schedule.at(-1)?.scheduledPayment ?? Money.zero(currency);
    totalRepayment = sumMoney(
      schedule.flatMap((row) => [
        row.scheduledPayment,
        row.fees,
        row.extraPayment,
        row.balloonPayment,
      ]),
      currency,
    );
    const monthlyRate = terms.annualRate.scaled === 0n
      ? "0"
      : `${terms.annualRate.sourcePercent}% ÷ 12`;
    audits.push(
      {
        title: "Monthly installment",
        formula: terms.annualRate.scaled === 0n
          ? "Payment = (Principal − Balloon) ÷ Number of months"
          : "Payment = (P − B/(1+r)^n) × [r(1+r)^n] / [(1+r)^n − 1]",
        substituted: terms.annualRate.scaled === 0n
          ? `(${money(principal)} − ${money(terms.balloonPayment)}) ÷ ${terms.termMonths}`
          : `P = ${money(principal)}, B = ${money(terms.balloonPayment)}, r = ${monthlyRate}, n = ${terms.termMonths}`,
        intermediate: [
          `Monthly periodic rate = ${monthlyRate}`,
          `Scheduled installments = ${terms.termMonths}`,
          `Modeled payments to payoff = ${repaymentPeriods}`,
          `Rounding-adjusted final scheduled installment = ${money(finalInstallment)}`,
          `Schedule-derived interest = ${money(totalInterest)}`,
        ],
        rounding: ROUNDING_DESCRIPTION,
        result: money(monthlyInstallment),
      },
      {
        title: "Total reducing-balance interest",
        formula: "Total interest = Sum of each period’s rounded interest charge",
        substituted: `Σ opening balance × (${terms.annualRate.sourcePercent}% ÷ 12) across ${schedule.length} payments`,
        intermediate: [
          `First-period interest = ${money(schedule[0]?.interest ?? Money.zero(currency))}`,
          `Final-period interest = ${money(schedule.at(-1)?.interest ?? Money.zero(currency))}`,
          "Interest decreases with the outstanding balance and any extra payments.",
        ],
        rounding: ROUNDING_DESCRIPTION,
        result: money(totalInterest),
      },
    );
  }

  const recurringFeesTotal = monthlyFees.multiplyRatio(BigInt(repaymentPeriods), 1n);
  const totalFees = financedFees.add(upfrontFees).add(recurringFeesTotal);
  const effectiveFinancingCost = totalInterest.add(totalFees);
  const firstModeledPayment = schedule[0];
  const estimatedMonthlyOutflow = terms.interestMethod === "reducing" && firstModeledPayment
    ? firstModeledPayment.scheduledPayment
        .add(firstModeledPayment.fees)
        .add(firstModeledPayment.extraPayment)
    : monthlyInstallment
        .add(monthlyFees)
        .add(terms.additionalMonthlyPayment);
  const cashRequiredUpfront = downPaymentAmount.add(upfrontFees);
  const loanToValueScaled =
    terms.vehiclePrice.minor === 0n
      ? 0n
      : roundDivide(basePrincipal.minor * RATE_SCALE, terms.vehiclePrice.minor);
  const effectiveAnnualRateScaled = terms.interestMethod === "reducing"
    ? (() => {
        const monthly = terms.annualRate.monthlyFraction();
        const compoundedNumerator = (monthly.denominator + monthly.numerator) ** 12n;
        const compoundedDenominator = monthly.denominator ** 12n;
        return roundDivide(
          (compoundedNumerator - compoundedDenominator) * RATE_SCALE,
          compoundedDenominator,
        );
      })()
    : null;

  if (effectiveAnnualRateScaled !== null) {
    audits.push({
      title: "Effective annual rate (fees excluded)",
      formula: "Effective annual rate = (1 + nominal annual rate ÷ 12)^12 − 1",
      substituted: `(1 + ${terms.annualRate.sourcePercent}% ÷ 12)^12 − 1`,
      intermediate: [
        "Assumes twelve equal monthly compounding periods.",
        "This is an effective annual rate, not a regulatory APR/APRC; fees are excluded.",
      ],
      rounding: "The rate is evaluated as an exact fixed-scale rational value and displayed to three decimal places.",
      result: formatScaledPercentage(effectiveAnnualRateScaled),
    });
  }

  audits.push(
    {
      title: "Total fees",
      formula: "Fees = Financed fees + Upfront fees + Monthly fees × Modeled payment periods",
      substituted: `${money(financedFees)} + ${money(upfrontFees)} + ${money(monthlyFees)} × ${repaymentPeriods}`,
      intermediate: [
        `Recurring fees over modeled payoff = ${money(recurringFeesTotal)}`,
        `Modeled fee-bearing payment periods = ${repaymentPeriods}`,
        `Financed fees are already included in principal; this value describes cost composition.`,
      ],
      rounding: ROUNDING_DESCRIPTION,
      result: money(totalFees),
    },
    {
      title: "Total repayment",
      formula: terms.interestMethod === "flat"
        ? "Loan repayment = Principal + Flat interest + Recurring fees"
        : "Loan repayment = Sum of scheduled payments + Extra payments + Balloon + Recurring fees",
      substituted: terms.interestMethod === "flat"
        ? `${money(principal)} + ${money(totalInterest)} + ${money(recurringFeesTotal)}`
        : `${repaymentPeriods} modeled payment periods, reconciled from the amortization schedule`,
      intermediate: [
        `Cash required upfront is shown separately: ${money(cashRequiredUpfront)}`,
        `Effective financing cost including every configured fee = ${money(effectiveFinancingCost)}`,
      ],
      rounding: ROUNDING_DESCRIPTION,
      result: money(totalRepayment),
    },
  );

  return {
    id: calculationId(),
    calculatedAt: new Date().toISOString(),
    terms,
    downPaymentAmount,
    basePrincipal,
    financedFees,
    upfrontFees,
    monthlyFees,
    principal,
    monthlyInstallment,
    finalInstallment,
    estimatedMonthlyOutflow,
    totalInterest,
    recurringFeesTotal,
    totalFees,
    totalRepayment,
    cashRequiredUpfront,
    effectiveFinancingCost,
    effectiveAnnualRateScaled,
    loanToValueScaled,
    schedule,
    annualSummary: summarizeAnnually(schedule),
    audits,
  };
}
