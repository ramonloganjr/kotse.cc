import type { AmortizationRow, AnnualSummaryRow } from "./loan";
import { Money, roundDivide, sumMoney } from "./money";
import { RATE_SCALE, type AnnualRate } from "./rate";

function validateAmortizationInputs(input: {
  readonly principal: Money;
  readonly annualRate: AnnualRate;
  readonly termMonths: number;
  readonly balloonPayment: Money;
}): void {
  if (!Number.isSafeInteger(input.termMonths) || input.termMonths < 1 || input.termMonths > 360) {
    throw new Error("Loan duration must be between 1 and 360 months.");
  }
  if (input.principal.isNegative()) throw new Error("Principal cannot be negative.");
  if (input.balloonPayment.currency !== input.principal.currency) {
    throw new Error("Balloon payment currency mismatch.");
  }
  if (input.balloonPayment.isNegative()) throw new Error("Balloon payment cannot be negative.");
  if (input.balloonPayment.minor > input.principal.minor) {
    throw new Error("Balloon payment cannot exceed the amount financed.");
  }
  if (input.annualRate.scaled < 0n || input.annualRate.scaled > RATE_SCALE) {
    throw new Error("Annual interest rate must be between 0% and 100%.");
  }
}

export function amortizedPayment(
  principal: Money,
  annualRate: AnnualRate,
  termMonths: number,
  balloonPayment: Money,
): Money {
  validateAmortizationInputs({ principal, annualRate, termMonths, balloonPayment });
  if (annualRate.scaled === 0n) {
    return Money.fromMinor(
      roundDivide(principal.minor - balloonPayment.minor, BigInt(termMonths)),
      principal.currency,
    );
  }
  const { numerator: rateNumerator, denominator: rateDenominator } =
    annualRate.monthlyFraction();
  const periods = BigInt(termMonths);
  const compoundedNumerator = (rateDenominator + rateNumerator) ** periods;
  const compoundedDenominator = rateDenominator ** periods;
  const paymentNumerator =
    (principal.minor * compoundedNumerator -
      balloonPayment.minor * compoundedDenominator) *
    rateNumerator;
  const paymentDenominator =
    rateDenominator * (compoundedNumerator - compoundedDenominator);
  return Money.fromMinor(
    roundDivide(paymentNumerator, paymentDenominator),
    principal.currency,
  );
}

export function generateAmortizationSchedule(input: {
  readonly principal: Money;
  readonly annualRate: AnnualRate;
  readonly termMonths: number;
  readonly scheduledPayment: Money;
  readonly monthlyFee: Money;
  readonly additionalMonthlyPayment: Money;
  readonly balloonPayment: Money;
}): readonly AmortizationRow[] {
  const { principal, annualRate, termMonths, scheduledPayment, monthlyFee } = input;
  validateAmortizationInputs({ principal, annualRate, termMonths, balloonPayment: input.balloonPayment });
  const currency = principal.currency;
  const paymentInputs = [scheduledPayment, monthlyFee, input.additionalMonthlyPayment];
  if (paymentInputs.some((amount) => amount.currency !== currency)) {
    throw new Error("Every amortization amount must use the principal currency.");
  }
  if (paymentInputs.some((amount) => amount.isNegative())) {
    throw new Error("Payments and recurring fees cannot be negative.");
  }
  const rows: AmortizationRow[] = [];
  const rate = annualRate.monthlyFraction();
  let balance = principal.minor;

  for (let paymentNumber = 1; paymentNumber <= termMonths && balance > 0n; paymentNumber += 1) {
    const opening = balance;
    const interest =
      annualRate.scaled === 0n
        ? 0n
        : roundDivide(opening * rate.numerator, rate.denominator);
    const isContractFinalPayment = paymentNumber === termMonths;

    let extra = isContractFinalPayment
      ? 0n
      : input.additionalMonthlyPayment.minor < balance
        ? input.additionalMonthlyPayment.minor
        : balance;
    let regularPrincipal: bigint;
    let balloon = 0n;
    let actualScheduledPayment: bigint;

    if (isContractFinalPayment) {
      balloon = input.balloonPayment.minor < balance ? input.balloonPayment.minor : balance;
      regularPrincipal = balance - balloon;
      actualScheduledPayment = regularPrincipal + interest;
    } else {
      const scheduledPrincipal = scheduledPayment.minor > interest
        ? scheduledPayment.minor - interest
        : 0n;
      regularPrincipal = scheduledPrincipal < balance ? scheduledPrincipal : balance;
      const remainingAfterScheduled = balance - regularPrincipal;
      if (extra > remainingAfterScheduled) extra = remainingAfterScheduled;
      actualScheduledPayment = regularPrincipal + interest;
    }

    balance -= regularPrincipal + extra + balloon;
    if (balance < 0n) balance = 0n;

    rows.push({
      paymentNumber,
      openingBalance: Money.fromMinor(opening, currency),
      scheduledPayment: Money.fromMinor(actualScheduledPayment, currency),
      principal: Money.fromMinor(regularPrincipal, currency),
      interest: Money.fromMinor(interest, currency),
      fees: monthlyFee,
      extraPayment: Money.fromMinor(extra, currency),
      balloonPayment: Money.fromMinor(balloon, currency),
      closingBalance: Money.fromMinor(balance, currency),
    });
  }

  return rows;
}

export function summarizeAnnually(
  schedule: readonly AmortizationRow[],
): readonly AnnualSummaryRow[] {
  if (schedule.length === 0) return [];
  const currency = schedule[0].openingBalance.currency;
  const groups = new Map<number, AmortizationRow[]>();
  for (const row of schedule) {
    const year = Math.ceil(row.paymentNumber / 12);
    groups.set(year, [...(groups.get(year) ?? []), row]);
  }
  return [...groups.entries()].map(([year, rows]) => ({
    year,
    openingBalance: rows[0].openingBalance,
    payments: sumMoney(rows.map((row) => row.scheduledPayment), currency),
    principal: sumMoney(rows.map((row) => row.principal), currency),
    interest: sumMoney(rows.map((row) => row.interest), currency),
    fees: sumMoney(rows.map((row) => row.fees), currency),
    extraPayments: sumMoney(rows.map((row) => row.extraPayment), currency),
    balloonPayments: sumMoney(rows.map((row) => row.balloonPayment), currency),
    closingBalance: rows.at(-1)?.closingBalance ?? Money.zero(currency),
  }));
}
