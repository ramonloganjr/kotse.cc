import { type CurrencyCode, currencyMinorFactor, isCurrencyCode } from "../domain/currency";
import type { FeeTreatment, LoanTerms } from "../domain/loan";
import { formatMoney, MAX_MAJOR_AMOUNT, Money, parseUnsignedScaled, roundDivide } from "../domain/money";
import { AnnualRate, RATE_SCALE } from "../domain/rate";

export interface FeeDraft {
  readonly id: string;
  readonly name: string;
  readonly amount: string;
  readonly treatment: FeeTreatment;
}

export interface LoanDraft {
  readonly currency: string;
  readonly vehiclePrice: string;
  readonly downPaymentType: "fixed" | "percentage";
  readonly downPayment: string;
  readonly annualRate: string;
  readonly termMonths: string;
  readonly interestMethod: "flat" | "reducing";
  readonly fees: readonly FeeDraft[];
  readonly balloonPayment: string;
  readonly additionalMonthlyPayment: string;
}

export type FieldErrors = Readonly<Record<string, string>>;
export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T; readonly errors: FieldErrors }
  | { readonly ok: false; readonly errors: FieldErrors };

const SAFE_NAME = /^[\p{L}\p{N} .,&()/'-]+$/u;
const FEE_TREATMENTS = new Set<FeeTreatment>(["financed", "upfront", "monthly"]);

const STANDARD_FEE_DRAFTS: readonly Omit<FeeDraft, "amount">[] = [
  { id: "processing", name: "Processing fee", treatment: "financed" },
  { id: "bank", name: "Bank fee", treatment: "financed" },
  { id: "insurance", name: "Insurance", treatment: "upfront" },
  { id: "registration", name: "Registration", treatment: "upfront" },
];

function createStandardFees(amount: string): readonly FeeDraft[] {
  return STANDARD_FEE_DRAFTS.map((fee) => ({ ...fee, amount }));
}

/**
 * The independently verified reference fixture behind the financial test suite and the
 * methodology document. It is deliberately not the calculator's initial state: a first
 * visit starts empty, from {@link createClearedLoanDraft}.
 */
export const DEFAULT_DRAFT: LoanDraft = {
  currency: "AED",
  vehiclePrice: "55365",
  downPaymentType: "fixed",
  downPayment: "11073",
  annualRate: "3.59",
  termMonths: "60",
  interestMethod: "flat",
  fees: createStandardFees("0"),
  balloonPayment: "0",
  additionalMonthlyPayment: "0",
};

/**
 * Returns a new, structurally valid form draft with no user-selected financial data.
 * UI reset behavior depends on receiving a fresh fee array on every call.
 */
export function createClearedLoanDraft(): LoanDraft {
  return {
    currency: "",
    vehiclePrice: "",
    downPaymentType: "fixed",
    downPayment: "",
    annualRate: "",
    termMonths: "",
    interestMethod: "flat",
    fees: createStandardFees(""),
    balloonPayment: "",
    additionalMonthlyPayment: "",
  };
}

function parseAmount(
  raw: string,
  currency: CurrencyCode,
  field: string,
  label: string,
  errors: Record<string, string>,
): Money | undefined {
  try {
    const amount = Money.fromMajor(raw || "0", currency, label);
    const maximum = MAX_MAJOR_AMOUNT * currencyMinorFactor(currency);
    if (amount.minor > maximum) {
      errors[field] = `${label} must not exceed 1 trillion major currency units.`;
      return undefined;
    }
    return amount;
  } catch (error) {
    errors[field] = error instanceof Error ? error.message : `${label} is invalid.`;
    return undefined;
  }
}

export function parseLoanDraft(draft: LoanDraft): ValidationResult<LoanTerms> {
  const errors: Record<string, string> = {};
  if (!isCurrencyCode(draft.currency)) {
    return { ok: false, errors: { currency: "Select a supported ISO 4217 currency." } };
  }
  const currency = draft.currency;
  const vehiclePrice = parseAmount(
    draft.vehiclePrice,
    currency,
    "vehiclePrice",
    "Vehicle price",
    errors,
  );
  const downPaymentAmount = parseAmount(
    draft.downPayment,
    currency,
    "downPayment",
    "Down payment",
    errors,
  );
  const balloonPayment = parseAmount(
    draft.balloonPayment,
    currency,
    "balloonPayment",
    "Balloon payment",
    errors,
  );
  const additionalMonthlyPayment = parseAmount(
    draft.additionalMonthlyPayment,
    currency,
    "additionalMonthlyPayment",
    "Additional monthly payment",
    errors,
  );

  let annualRate: AnnualRate | undefined;
  try {
    annualRate = AnnualRate.fromPercent(draft.annualRate);
  } catch (error) {
    errors.annualRate = error instanceof Error ? error.message : "Interest rate is invalid.";
  }

  const termValue = typeof draft.termMonths === "string" ? draft.termMonths.trim() : "";
  if (!/^\d{1,3}$/.test(termValue)) {
    errors.termMonths = "Enter a whole number of months between 1 and 360.";
  }
  const termMonths = Number(termValue);
  if (!Number.isSafeInteger(termMonths) || termMonths < 1 || termMonths > 360) {
    errors.termMonths = "Loan duration must be between 1 and 360 months.";
  }
  if (vehiclePrice?.minor === 0n) errors.vehiclePrice = "Vehicle price must be greater than zero.";

  let downPayment: LoanTerms["downPayment"] | undefined;
  if (draft.downPaymentType === "fixed") {
    if (downPaymentAmount) downPayment = { type: "fixed", amount: downPaymentAmount };
    if (vehiclePrice && downPaymentAmount && downPaymentAmount.minor > vehiclePrice.minor) {
      errors.downPayment = "Down payment cannot exceed the vehicle price.";
    }
  } else if (draft.downPaymentType === "percentage") {
    try {
      const percentage = parseUnsignedScaled(draft.downPayment, 9, "Down payment percentage");
      if (percentage > 100n * RATE_SCALE) {
        errors.downPayment = "Down payment percentage must be between 0% and 100%.";
      } else {
        downPayment = {
          type: "percentage",
          percentageScaled: roundDivide(percentage, 100n),
        };
      }
    } catch (error) {
      errors.downPayment = error instanceof Error ? error.message : "Down payment is invalid.";
    }
  } else {
    errors.downPayment = "Select a fixed or percentage down payment.";
  }

  const feeIds = new Set<string>();
  const feeDrafts = Array.isArray(draft.fees) ? draft.fees.slice(0, 51) : [];
  if (!Array.isArray(draft.fees) || draft.fees.length > 50) {
    errors.fees = "Provide no more than 50 fees and charges.";
  }
  const fees = feeDrafts.flatMap((fee, index) => {
    const feeId = typeof fee?.id === "string" ? fee.id : "";
    const field = `fee.${feeId || index}`;
    if (!feeId || feeIds.has(feeId)) {
      errors[field] = "Each fee must have a unique identifier.";
      return [];
    }
    feeIds.add(feeId);
    const name = typeof fee.name === "string" ? fee.name.trim() : "";
    if (!name || name.length > 60 || !SAFE_NAME.test(name)) {
      errors[field] = "Use a short fee name without control or markup characters.";
      return [];
    }
    if (!FEE_TREATMENTS.has(fee.treatment)) {
      errors[field] = "Select financed, upfront, or monthly fee treatment.";
      return [];
    }
    const amount = parseAmount(fee.amount, currency, field, name, errors);
    if (!amount) return [];
    return [{ id: feeId, name, amount, treatment: fee.treatment }];
  });

  const maximumMinor = MAX_MAJOR_AMOUNT * currencyMinorFactor(currency);
  const aggregateFees = fees.reduce((total, fee) => total + fee.amount.minor, 0n);
  if (aggregateFees > maximumMinor) {
    errors.fees = "Combined fees must not exceed 1 trillion major currency units.";
  }
  if (vehiclePrice && downPayment) {
    const resolvedDownPayment = downPayment.type === "fixed"
      ? downPayment.amount
      : vehiclePrice.multiplyRatio(downPayment.percentageScaled, RATE_SCALE);
    const financedFeeMinor = fees
      .filter((fee) => fee.treatment === "financed")
      .reduce((total, fee) => total + fee.amount.minor, 0n);
    const amountFinancedMinor =
      vehiclePrice.minor - resolvedDownPayment.minor + financedFeeMinor;
    if (amountFinancedMinor > maximumMinor) {
      errors.fees = "Vehicle balance plus financed fees must not exceed 1 trillion major currency units.";
    }
    // The domain throws when the balloon exceeds the amount financed. Surface it as a
    // field error first so the calculation layer is never asked to build an impossible loan.
    if (
      !errors.downPayment &&
      balloonPayment &&
      amountFinancedMinor >= 0n &&
      balloonPayment.minor > amountFinancedMinor
    ) {
      errors.balloonPayment = `Balloon payment cannot exceed the amount financed (${formatMoney(
        Money.fromMinor(amountFinancedMinor, currency),
      )}).`;
    }
  }

  if (draft.interestMethod !== "flat" && draft.interestMethod !== "reducing") {
    errors.interestMethod = "Select flat-rate or reducing-balance interest.";
  }

  if (Object.keys(errors).length > 0 || !vehiclePrice || !downPayment || !annualRate || !balloonPayment || !additionalMonthlyPayment) {
    return { ok: false, errors };
  }

  const terms: LoanTerms = {
    currency,
    vehiclePrice,
    downPayment,
    annualRate,
    termMonths,
    interestMethod: draft.interestMethod,
    fees,
    balloonPayment,
    additionalMonthlyPayment,
  };
  return { ok: true, value: terms, errors: {} };
}

/**
 * Cleans pasted or typed monetary text without inventing a different number.
 *
 * Whitespace and common currency decoration are dropped, because removing them cannot
 * change the value. Anything else unexpected (letters, exponent notation, arithmetic
 * signs) is preserved so validation reports a clear error instead of silently rewriting
 * the input: stripping characters from "1e5" would otherwise produce 15.
 */
export function normalizeNumericInput(value: string): string {
  const withoutDecoration = value
    .replace(/^\s*[A-Za-z]{3}\s|\s[A-Za-z]{3}\s*$/g, " ")
    .replace(/[\s\u00a0\u202f'\u2019$\u20ac\u00a3\u00a5\u20b9\u20a8\u20b1\u20a6]/g, "");
  const cleaned = /^[\d.,]*$/.test(withoutDecoration)
    ? withoutDecoration
    : Array.from(withoutDecoration)
        .filter((character) => {
          const code = character.codePointAt(0) ?? 0;
          return code >= 32 && code !== 127 && character !== "<" && character !== ">";
        })
        .join("");
  return cleaned.slice(0, 32);
}
