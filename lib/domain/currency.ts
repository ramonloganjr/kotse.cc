export const CURRENCIES = {
  AED: { code: "AED", minorUnits: 2, name: "UAE dirham" },
  PHP: { code: "PHP", minorUnits: 2, name: "Philippine peso" },
  INR: { code: "INR", minorUnits: 2, name: "Indian rupee" },
  PKR: { code: "PKR", minorUnits: 2, name: "Pakistani rupee" },
  BDT: { code: "BDT", minorUnits: 2, name: "Bangladeshi taka" },
  NPR: { code: "NPR", minorUnits: 2, name: "Nepalese rupee" },
  LKR: { code: "LKR", minorUnits: 2, name: "Sri Lankan rupee" },
  EGP: { code: "EGP", minorUnits: 2, name: "Egyptian pound" },
  USD: { code: "USD", minorUnits: 2, name: "US dollar" },
  EUR: { code: "EUR", minorUnits: 2, name: "Euro" },
  GBP: { code: "GBP", minorUnits: 2, name: "British pound" },
  SAR: { code: "SAR", minorUnits: 2, name: "Saudi riyal" },
  QAR: { code: "QAR", minorUnits: 2, name: "Qatari riyal" },
  OMR: { code: "OMR", minorUnits: 3, name: "Omani rial" },
  KWD: { code: "KWD", minorUnits: 3, name: "Kuwaiti dinar" },
  BHD: { code: "BHD", minorUnits: 3, name: "Bahraini dinar" },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;

export function isCurrencyCode(value: string): value is CurrencyCode {
  return Object.prototype.hasOwnProperty.call(CURRENCIES, value);
}

export function currencyMinorFactor(currency: CurrencyCode): bigint {
  return 10n ** BigInt(CURRENCIES[currency].minorUnits);
}
