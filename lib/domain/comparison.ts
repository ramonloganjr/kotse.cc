import { calculateLoan, type CalculationOptions } from "./calculator";
import type { LoanTerms, TermComparison } from "./loan";
import { Money, roundDivide } from "./money";

export function compareTerms(
  selectedTerms: LoanTerms,
  terms: readonly number[] = [12, 24, 36, 48, 60],
  options: CalculationOptions = {},
): readonly TermComparison[] {
  const uniqueTerms = [...new Set([...terms, selectedTerms.termMonths])]
    .filter((term) => Number.isSafeInteger(term) && term > 0 && term <= 360)
    .sort((left, right) => left - right);
  const calculations = uniqueTerms.map((termMonths) =>
    calculateLoan({ ...selectedTerms, termMonths }, options),
  );
  const shortest = calculations[0];
  const selected =
    calculations.find((item) => item.terms.termMonths === selectedTerms.termMonths) ??
    calculations[0];

  return calculations.map((calculation) => ({
    termMonths: calculation.terms.termMonths,
    monthlyInstallment: calculation.monthlyInstallment,
    totalInterest: calculation.totalInterest,
    totalRepayment: calculation.totalRepayment,
    annualInterestImpact: Money.fromMinor(
      calculation.terms.termMonths === 0
        ? 0n
        : roundDivide(
            calculation.totalInterest.minor * 12n,
            BigInt(calculation.terms.termMonths),
          ),
      calculation.terms.currency,
    ),
    differenceFromShortest: Money.fromMinor(
      calculation.totalRepayment.minor - shortest.totalRepayment.minor,
      calculation.terms.currency,
    ),
    differenceFromSelected: Money.fromMinor(
      calculation.totalRepayment.minor - selected.totalRepayment.minor,
      calculation.terms.currency,
    ),
    effectiveFinancingCost: calculation.effectiveFinancingCost,
  }));
}
