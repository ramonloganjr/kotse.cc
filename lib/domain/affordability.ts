import { calculateLoan } from "./calculator";
import type { LoanTerms } from "./loan";
import { Money, sumMoney } from "./money";
import { RATE_SCALE } from "./rate";

function termsForVehiclePrice(terms: LoanTerms, vehiclePrice: Money): LoanTerms {
  const downPayment = terms.downPayment.type === "fixed"
    ? { type: "fixed" as const, amount: terms.downPayment.amount.min(vehiclePrice) }
    : terms.downPayment;
  const downPaymentAmount = downPayment.type === "fixed"
    ? downPayment.amount
    : vehiclePrice.multiplyRatio(downPayment.percentageScaled, RATE_SCALE);
  const financedFees = sumMoney(
    terms.fees
      .filter((fee) => fee.treatment === "financed")
      .map((fee) => fee.amount),
    terms.currency,
  );
  const maximumBalloon = vehiclePrice.subtract(downPaymentAmount).add(financedFees);
  return {
    ...terms,
    vehiclePrice,
    downPayment,
    balloonPayment: terms.balloonPayment.min(maximumBalloon),
  };
}

export function maximumVehiclePriceForPayment(
  terms: LoanTerms,
  targetMonthlyPayment: Money,
): Money {
  if (targetMonthlyPayment.currency !== terms.currency) {
    throw new Error("Target payment currency mismatch.");
  }
  let low = 1n;
  let high = 1_000_000_000_000n;
  const factor = 10n ** BigInt(terms.vehiclePrice.toMajorString().split(".")[1]?.length ?? 2);
  high *= factor;
  let best = 0n;
  for (let iteration = 0; iteration < 80 && low <= high; iteration += 1) {
    const midpoint = (low + high) / 2n;
    const candidate = Money.fromMinor(midpoint, terms.currency);
    let calculation: ReturnType<typeof calculateLoan>;
    try {
      calculation = calculateLoan(termsForVehiclePrice(terms, candidate));
    } catch {
      high = midpoint - 1n;
      continue;
    }
    if (calculation.estimatedMonthlyOutflow.minor <= targetMonthlyPayment.minor) {
      best = midpoint;
      low = midpoint + 1n;
    } else {
      high = midpoint - 1n;
    }
  }
  return Money.fromMinor(best, terms.currency);
}

export function requiredDownPaymentForTarget(
  terms: LoanTerms,
  targetMonthlyPayment: Money,
): Money | null {
  let low = 0n;
  let high = terms.vehiclePrice.minor;
  let best: bigint | null = null;
  while (low <= high) {
    const midpoint = (low + high) / 2n;
    const calculation = calculateLoan({
      ...terms,
      downPayment: { type: "fixed", amount: Money.fromMinor(midpoint, terms.currency) },
      balloonPayment: terms.balloonPayment.min(Money.fromMinor(terms.vehiclePrice.minor - midpoint, terms.currency)),
    });
    if (calculation.estimatedMonthlyOutflow.minor <= targetMonthlyPayment.minor) {
      best = midpoint;
      high = midpoint - 1n;
    } else {
      low = midpoint + 1n;
    }
  }
  return best === null ? null : Money.fromMinor(best, terms.currency);
}
