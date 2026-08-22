import { DEFAULT_DISPLAY_LOCALE } from "../i18n/locale";
import { parseUnsignedScaled, roundDivide } from "./money";

export const RATE_SCALE = 1_000_000_000n;

export function formatScaledPercentage(
  scaledFraction: bigint,
  fractionDigits = 3,
): string {
  if (!Number.isSafeInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 9) {
    throw new RangeError("Percentage precision must be between 0 and 9 digits.");
  }
  const displayScale = 10n ** BigInt(fractionDigits);
  const scaledPercent = roundDivide(
    scaledFraction * 100n * displayScale,
    RATE_SCALE,
  );
  const sign = scaledPercent < 0n ? "−" : "";
  const absolute = scaledPercent < 0n ? -scaledPercent : scaledPercent;
  const whole = absolute / displayScale;
  if (fractionDigits === 0) return `${sign}${whole}%`;
  const fraction = (absolute % displayScale).toString().padStart(fractionDigits, "0");
  return `${sign}${whole}.${fraction}%`;
}

export class AnnualRate {
  readonly scaled: bigint;
  readonly sourcePercent: string;

  private constructor(scaled: bigint, sourcePercent: string) {
    this.scaled = scaled;
    this.sourcePercent = sourcePercent;
  }

  static fromPercent(raw: string): AnnualRate {
    const percentScaled = parseUnsignedScaled(raw, 9, "Annual interest rate");
    if (percentScaled > 100n * RATE_SCALE) {
      throw new Error("Annual interest rate must be between 0% and 100%.");
    }
    return new AnnualRate(roundDivide(percentScaled, 100n), raw.trim());
  }

  static zero(): AnnualRate {
    return new AnnualRate(0n, "0");
  }

  monthlyFraction(): { numerator: bigint; denominator: bigint } {
    return { numerator: this.scaled, denominator: RATE_SCALE * 12n };
  }

  format(locale: string = DEFAULT_DISPLAY_LOCALE): string {
    const value = Number(this.scaled) / Number(RATE_SCALE);
    return new Intl.NumberFormat(locale, {
      style: "percent",
      minimumFractionDigits: 0,
      maximumFractionDigits: 6,
    }).format(value);
  }
}
