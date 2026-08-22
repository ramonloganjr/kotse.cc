import { CURRENCIES, type CurrencyCode, currencyMinorFactor } from "./currency";
import { DEFAULT_DISPLAY_LOCALE } from "../i18n/locale";

export type RoundingMode = "half-up" | "down";

const DECIMAL_PATTERN = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/;
const MAX_INPUT_LENGTH = 32;
export const MAX_MAJOR_AMOUNT = 1_000_000_000_000n;

export function roundDivide(
  numerator: bigint,
  denominator: bigint,
  mode: RoundingMode = "half-up",
): bigint {
  if (denominator <= 0n) throw new RangeError("The divisor must be greater than zero.");
  const sign = numerator < 0n ? -1n : 1n;
  const absolute = numerator < 0n ? -numerator : numerator;
  const quotient = absolute / denominator;
  const remainder = absolute % denominator;
  const rounded =
    mode === "half-up" && remainder * 2n >= denominator ? quotient + 1n : quotient;
  return rounded * sign;
}

export function parseUnsignedScaled(
  raw: string,
  scaleDigits: number,
  label = "Value",
): bigint {
  const input = raw.trim();
  if (input.length === 0) throw new Error(`${label} is required.`);
  if (input.length > MAX_INPUT_LENGTH || !DECIMAL_PATTERN.test(input)) {
    throw new Error(`${label} must be a valid positive decimal number.`);
  }
  const value = input.replaceAll(",", "");
  const [whole, fraction = ""] = value.split(".");
  const scale = 10n ** BigInt(scaleDigits);
  const kept = fraction.slice(0, scaleDigits).padEnd(scaleDigits, "0");
  let result = BigInt(whole) * scale + BigInt(kept || "0");
  const firstDiscarded = fraction.at(scaleDigits);
  if (firstDiscarded && firstDiscarded >= "5") result += 1n;
  return result;
}

export class Money {
  readonly minor: bigint;
  readonly currency: CurrencyCode;

  private constructor(minor: bigint, currency: CurrencyCode) {
    this.minor = minor;
    this.currency = currency;
  }

  static fromMinor(minor: bigint, currency: CurrencyCode): Money {
    return new Money(minor, currency);
  }

  static fromMajor(raw: string, currency: CurrencyCode, label = "Amount"): Money {
    const minor = parseUnsignedScaled(raw, CURRENCIES[currency].minorUnits, label);
    return new Money(minor, currency);
  }

  static zero(currency: CurrencyCode): Money {
    return new Money(0n, currency);
  }

  private assertSameCurrency(other: Money): void {
    if (other.currency !== this.currency) {
      throw new Error(`Currency mismatch: ${this.currency} and ${other.currency}.`);
    }
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.minor + other.minor, this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.minor - other.minor, this.currency);
  }

  multiplyRatio(numerator: bigint, denominator: bigint): Money {
    return new Money(roundDivide(this.minor * numerator, denominator), this.currency);
  }

  min(other: Money): Money {
    this.assertSameCurrency(other);
    return this.minor <= other.minor ? this : other;
  }

  isNegative(): boolean {
    return this.minor < 0n;
  }

  isZero(): boolean {
    return this.minor === 0n;
  }

  toMajorString(): string {
    const factor = currencyMinorFactor(this.currency);
    const absolute = this.minor < 0n ? -this.minor : this.minor;
    const whole = absolute / factor;
    const fraction = absolute % factor;
    const digits = CURRENCIES[this.currency].minorUnits;
    const sign = this.minor < 0n ? "-" : "";
    return `${sign}${whole}.${fraction.toString().padStart(digits, "0")}`;
  }
}

export function sumMoney(values: readonly Money[], currency: CurrencyCode): Money {
  return Money.fromMinor(
    values.reduce((total, value) => {
      if (value.currency !== currency) throw new Error("Cannot sum different currencies.");
      return total + value.minor;
    }, 0n),
    currency,
  );
}

export function formatMoney(
  money: Money,
  locale: string = DEFAULT_DISPLAY_LOCALE,
  display: "code" | "symbol" = "code",
): string {
  const digits = CURRENCIES[money.currency].minorUnits;
  const factor = currencyMinorFactor(money.currency);
  const absolute = money.minor < 0n ? -money.minor : money.minor;
  const whole = absolute / factor;
  const fraction = (absolute % factor).toString().padStart(digits, "0");
  const parts = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currency,
    currencyDisplay: display,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).formatToParts(whole);
  const formatted = parts
    .filter((part) => part.type !== "minusSign")
    .map((part) => (part.type === "fraction" ? fraction : part.value))
    .join("");
  return money.minor < 0n ? `−${formatted}` : formatted;
}
