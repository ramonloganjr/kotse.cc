import assert from "node:assert/strict";
import test from "node:test";
import { createEmptyFinancingWorkspace, updateFinancingWorkspace } from "../../lib/application/financing-workspace";
import { createClearedLoanDraft, DEFAULT_DRAFT, normalizeNumericInput, parseLoanDraft, type LoanDraft } from "../../lib/application/loan-schema";
import { maximumVehiclePriceForPayment } from "../../lib/domain/affordability";
import { calculateLoan } from "../../lib/domain/calculator";
import { compareTerms } from "../../lib/domain/comparison";
import { Money, roundDivide } from "../../lib/domain/money";
import { buildBrandedReport } from "../../lib/infrastructure/report-model";

function calculate(overrides: Partial<LoanDraft> = {}) {
  const parsed = parseLoanDraft({ ...DEFAULT_DRAFT, ...overrides });
  assert.equal(parsed.ok, true, `Expected valid terms: ${JSON.stringify(parsed.errors)}`);
  if (!parsed.ok) throw new Error("unreachable");
  return calculateLoan(parsed.value);
}

test("independently verified flat-rate fixture", () => {
  const result = calculate();
  assert.equal(result.principal.toMajorString(), "44292.00");
  assert.equal(result.totalInterest.toMajorString(), "7950.41");
  assert.equal(result.monthlyInstallment.toMajorString(), "870.71");
  assert.equal(result.finalInstallment.toMajorString(), "870.52");
  assert.equal(result.totalRepayment.toMajorString(), "52242.41");
  const reconciled =
    result.monthlyInstallment.minor * BigInt(result.terms.termMonths - 1) +
    result.finalInstallment.minor +
    result.terms.balloonPayment.minor;
  assert.equal(reconciled, result.principal.minor + result.totalInterest.minor);
});

test("creates a fresh, country-neutral draft for clearing the form", () => {
  const cleared = createClearedLoanDraft();
  const second = createClearedLoanDraft();

  assert.equal(cleared.currency, "");
  assert.equal(cleared.vehiclePrice, "");
  assert.equal(cleared.downPayment, "");
  assert.equal(cleared.annualRate, "");
  assert.equal(cleared.termMonths, "");
  assert.equal(cleared.balloonPayment, "");
  assert.equal(cleared.additionalMonthlyPayment, "");
  assert.equal(cleared.downPaymentType, "fixed");
  assert.equal(cleared.interestMethod, "flat");
  assert.ok(cleared.fees.every((fee) => fee.amount === ""));
  assert.notEqual(cleared.fees, second.fees);
  assert.equal(parseLoanDraft(cleared).ok, false);
});

test("builds every export from the official Kotse brand and structured financial data", () => {
  const result = calculate();
  const report = buildBrandedReport(result);
  assert.equal(report.brand.productName, "Car Loan Finance Estimator");
  assert.equal(report.brand.primary, "#0165E1");
  assert.equal(report.brand.secondary, "#17A9FD");
  assert.equal(report.brand.logo, "/kotse-logo-light-background.svg");
  assert.equal(report.calculationId, result.id);
  assert.match(report.monthlyPayment, /AED\s*870\.71/);
  assert.ok(report.terms.some((metric) => metric.label === "Amount financed" && /44,292\.00/.test(metric.value)));
  assert.ok(report.costs.some((metric) => metric.label === "Total loan repayment" && /52,242\.41/.test(metric.value)));
  assert.equal(report.audits.length, result.audits.length);
  assert.match(report.disclaimer, /informational and comparison purposes only/i);
  assert.doesNotMatch(JSON.stringify(report), /Karen/i);
});

test("adds professional context to exports without changing financial results", () => {
  const result = calculate();
  let workspace = createEmptyFinancingWorkspace("dealership");
  workspace = updateFinancingWorkspace(workspace, "customerReference", "CLIENT-014");
  workspace = updateFinancingWorkspace(workspace, "vehicleYear", "2026");
  workspace = updateFinancingWorkspace(workspace, "vehicleMake", "Kotse Motors");
  workspace = updateFinancingWorkspace(workspace, "vehicleModel", "Atlas");
  workspace = updateFinancingWorkspace(workspace, "organizationName", "Example Automotive");

  const report = buildBrandedReport(result, workspace);

  assert.equal(report.title, "Dealership financing estimate");
  assert.equal(report.status, "ESTIMATE - NOT A LENDER QUOTATION");
  assert.equal(report.audience, "Dealership");
  assert.ok(report.context.some((metric) => metric.label === "Customer reference" && metric.value === "CLIENT-014"));
  assert.ok(report.context.some((metric) => metric.label === "Vehicle" && metric.value === "2026 Kotse Motors Atlas"));
  assert.ok(report.context.some((metric) => metric.label === "Organization" && metric.value === "Example Automotive"));
  assert.match(report.monthlyPayment, /AED\s*870\.71/);
  assert.equal(result.principal.toMajorString(), "44292.00");
});

test("handles 0% reducing-balance financing without division by zero", () => {
  const result = calculate({
    vehiclePrice: "12000",
    downPayment: "0",
    annualRate: "0",
    termMonths: "12",
    interestMethod: "reducing",
  });
  assert.equal(result.monthlyInstallment.toMajorString(), "1000.00");
  assert.equal(result.totalInterest.toMajorString(), "0.00");
  assert.equal(result.schedule.at(-1)?.closingBalance.toMajorString(), "0.00");
});

test("matches a standard 6% amortized payment fixture", () => {
  const result = calculate({
    vehiclePrice: "100000",
    downPayment: "0",
    annualRate: "6",
    termMonths: "12",
    interestMethod: "reducing",
  });
  assert.equal(result.monthlyInstallment.toMajorString(), "8606.64");
  assert.equal(result.finalInstallment.toMajorString(), "8606.69");
  assert.equal(result.totalInterest.toMajorString(), "3279.73");
  assert.equal(result.totalRepayment.toMajorString(), "103279.73");
  assert.equal(result.effectiveAnnualRateScaled, 61_677_812n);
  assert.equal(result.schedule.length, 12);
  assert.equal(result.schedule.at(-1)?.closingBalance.toMajorString(), "0.00");
  const principalPaid = result.schedule.reduce(
    (sum, row) => sum + row.principal.minor + row.extraPayment.minor + row.balloonPayment.minor,
    0n,
  );
  assert.equal(principalPaid, result.principal.minor);
});

test("does not infer APR or an effective rate from a flat rate", () => {
  assert.equal(calculate().effectiveAnnualRateScaled, null);
});

test("supports common and custom loan durations", () => {
  for (const termMonths of [12, 24, 36, 48, 60, 77]) {
    const result = calculate({ termMonths: String(termMonths), interestMethod: "reducing" });
    assert.equal(result.schedule.length, termMonths);
    assert.equal(result.schedule.at(-1)?.closingBalance.minor, 0n);
  }
});

test("supports fixed and percentage down payments", () => {
  const fixed = calculate({ vehiclePrice: "100000", downPayment: "20000" });
  const percentage = calculate({
    vehiclePrice: "100000",
    downPaymentType: "percentage",
    downPayment: "20",
  });
  assert.equal(fixed.basePrincipal.toMajorString(), "80000.00");
  assert.equal(percentage.basePrincipal.toMajorString(), "80000.00");
});

test("supports 100% financing and very large valid down payments", () => {
  assert.equal(calculate({ vehiclePrice: "100000", downPayment: "0" }).basePrincipal.toMajorString(), "100000.00");
  assert.equal(calculate({ vehiclePrice: "100000", downPayment: "99999.99" }).basePrincipal.toMajorString(), "0.01");
});

test("applies financed, upfront, and monthly fees without duplicating them", () => {
  const result = calculate({
    vehiclePrice: "50000",
    downPayment: "10000",
    termMonths: "12",
    annualRate: "0",
    fees: [
      { id: "processing", name: "Processing fee", amount: "500", treatment: "financed" },
      { id: "insurance", name: "Insurance", amount: "1200", treatment: "upfront" },
      { id: "service", name: "Monthly service", amount: "10", treatment: "monthly" },
    ],
  });
  assert.equal(result.principal.toMajorString(), "40500.00");
  assert.equal(result.cashRequiredUpfront.toMajorString(), "11200.00");
  assert.equal(result.totalFees.toMajorString(), "1820.00");
  assert.equal(result.estimatedMonthlyOutflow.toMajorString(), "3385.00");
});

test("balloon payments preserve a zero maturity balance", () => {
  const result = calculate({
    vehiclePrice: "80000",
    downPayment: "0",
    annualRate: "4.25",
    termMonths: "48",
    interestMethod: "reducing",
    balloonPayment: "15000",
  });
  assert.equal(result.schedule.at(-1)?.balloonPayment.toMajorString(), "15000.00");
  assert.equal(result.schedule.at(-1)?.closingBalance.minor, 0n);
  const finalRow = result.schedule.at(-1);
  assert.ok(finalRow);
  assert.equal(
    finalRow.scheduledPayment.minor,
    finalRow.principal.minor + finalRow.interest.minor,
  );
  assert.equal(
    finalRow.openingBalance.minor,
    finalRow.principal.minor + finalRow.extraPayment.minor +
      finalRow.balloonPayment.minor + finalRow.closingBalance.minor,
  );
  assert.equal(
    result.annualSummary.reduce((sum, row) => sum + row.balloonPayments.minor, 0n),
    result.terms.balloonPayment.minor,
  );
});

test("additional monthly payments shorten payoff and reduce interest", () => {
  const standard = calculate({ vehiclePrice: "90000", downPayment: "0", interestMethod: "reducing", annualRate: "5", termMonths: "60" });
  const accelerated = calculate({ vehiclePrice: "90000", downPayment: "0", interestMethod: "reducing", annualRate: "5", termMonths: "60", additionalMonthlyPayment: "500" });
  assert.ok(accelerated.schedule.length < standard.schedule.length);
  assert.ok(accelerated.totalInterest.minor < standard.totalInterest.minor);
  assert.equal(accelerated.schedule.at(-1)?.closingBalance.minor, 0n);
});

test("stops recurring fees when reducing-balance extra payments complete payoff", () => {
  const result = calculate({
    vehiclePrice: "24000",
    downPayment: "0",
    annualRate: "6",
    termMonths: "60",
    interestMethod: "reducing",
    additionalMonthlyPayment: "500",
    fees: [
      { id: "monthly", name: "Monthly service", amount: "10", treatment: "monthly" },
    ],
  });
  assert.ok(result.schedule.length < result.terms.termMonths);
  assert.equal(result.recurringFeesTotal.minor, 1_000n * BigInt(result.schedule.length));
  assert.equal(
    result.totalFees.minor,
    result.recurringFeesTotal.minor,
  );
  assert.equal(
    result.totalRepayment.minor,
    result.schedule.reduce(
      (sum, row) => sum + row.scheduledPayment.minor + row.extraPayment.minor +
        row.balloonPayment.minor + row.fees.minor,
      0n,
    ),
  );
});

test("reconciles every amortization row and aggregate without residual drift", () => {
  const fixtures: Partial<LoanDraft>[] = [
    { vehiclePrice: "100000", downPayment: "0", annualRate: "6", termMonths: "12", interestMethod: "reducing" },
    { vehiclePrice: "87234.55", downPaymentType: "percentage", downPayment: "17.5", annualRate: "3.875", termMonths: "77", interestMethod: "reducing" },
    { currency: "KWD", vehiclePrice: "48000.125", downPayment: "12000.005", annualRate: "4.125", termMonths: "48", interestMethod: "reducing", balloonPayment: "7000.001", additionalMonthlyPayment: "125.555" },
    { currency: "BHD", vehiclePrice: "1.000", downPayment: "0", annualRate: "100", termMonths: "360", interestMethod: "reducing" },
  ];
  for (const fixture of fixtures) {
    const result = calculate(fixture);
    for (const row of result.schedule) {
      assert.equal(
        row.scheduledPayment.minor,
        row.principal.minor + row.interest.minor,
        `payment decomposition failed at row ${row.paymentNumber}`,
      );
      assert.equal(
        row.openingBalance.minor,
        row.principal.minor + row.extraPayment.minor + row.balloonPayment.minor +
          row.closingBalance.minor,
        `balance reconciliation failed at row ${row.paymentNumber}`,
      );
    }
    assert.equal(result.schedule.at(-1)?.closingBalance.minor ?? 0n, 0n);
    assert.equal(
      result.schedule.reduce(
        (sum, row) => sum + row.principal.minor + row.extraPayment.minor + row.balloonPayment.minor,
        0n,
      ),
      result.principal.minor,
    );
    assert.equal(
      result.schedule.reduce((sum, row) => sum + row.interest.minor, 0n),
      result.totalInterest.minor,
    );
  }
});

test("uses ISO currency minor units and half-up rounding", () => {
  assert.equal(Money.fromMajor("1.2345", "KWD").toMajorString(), "1.235");
  assert.equal(Money.fromMajor("1.2344", "KWD").toMajorString(), "1.234");
  assert.equal(Money.fromMajor("9.995", "AED").toMajorString(), "10.00");
});

test("term comparisons include selected and custom durations", () => {
  const parsed = parseLoanDraft({ ...DEFAULT_DRAFT, termMonths: "42" });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const rows = compareTerms(parsed.value);
  assert.deepEqual(rows.map((row) => row.termMonths), [12, 24, 36, 42, 48, 60]);
  assert.equal(rows[0].differenceFromShortest.minor, 0n);
  for (const row of rows) {
    assert.equal(
      row.annualInterestImpact.minor,
      roundDivide(row.totalInterest.minor * 12n, BigInt(row.termMonths)),
    );
  }
});

test("affordability search remains valid with a fixed down payment and balloon", () => {
  const parsed = parseLoanDraft({
    ...DEFAULT_DRAFT,
    vehiclePrice: "100000",
    downPayment: "40000",
    balloonPayment: "20000",
    interestMethod: "reducing",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const target = Money.fromMajor("100", parsed.value.currency);
  const maximum = maximumVehiclePriceForPayment(parsed.value, target);
  assert.ok(maximum.minor > 0n);
  const verificationTerms = {
    ...parsed.value,
    vehiclePrice: maximum,
    downPayment: {
      type: "fixed" as const,
      amount: parsed.value.downPayment.type === "fixed"
        ? parsed.value.downPayment.amount.min(maximum)
        : Money.zero(parsed.value.currency),
    },
    balloonPayment: Money.zero(parsed.value.currency),
  };
  assert.doesNotThrow(() => calculateLoan(verificationTerms));
});

test("rejects malformed grouped decimals and tampered runtime enum values", () => {
  assert.throws(() => Money.fromMajor("1,2", "AED"), /valid positive decimal/);
  assert.equal(Money.fromMajor("1,234.56", "AED").toMajorString(), "1234.56");
  const invalidMethod = {
    ...DEFAULT_DRAFT,
    interestMethod: "compound",
  } as unknown as LoanDraft;
  assert.equal(parseLoanDraft(invalidMethod).ok, false);
  const invalidFee = {
    ...DEFAULT_DRAFT,
    fees: [{ id: "x", name: "Invalid fee", amount: "10", treatment: "hidden" }],
  } as unknown as LoanDraft;
  assert.equal(parseLoanDraft(invalidFee).ok, false);
});

test("domain validation rejects negative balloon and additional payments", () => {
  const parsed = parseLoanDraft(DEFAULT_DRAFT);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.throws(
    () => calculateLoan({
      ...parsed.value,
      balloonPayment: Money.fromMinor(-1n, parsed.value.currency),
    }),
    /Balloon payment cannot be negative/,
  );
  assert.throws(
    () => calculateLoan({
      ...parsed.value,
      additionalMonthlyPayment: Money.fromMinor(-1n, parsed.value.currency),
    }),
    /Additional monthly payment cannot be negative/,
  );
});

test("rejects invalid, non-finite, negative, oversized, and unsupported inputs", () => {
  const cases: Partial<LoanDraft>[] = [
    { vehiclePrice: "0" },
    { vehiclePrice: "-1" },
    { vehiclePrice: "NaN" },
    { vehiclePrice: "Infinity" },
    { vehiclePrice: "1000000000001" },
    { downPayment: "999999", vehiclePrice: "50000" },
    { annualRate: "100.01" },
    { termMonths: "0" },
    { termMonths: "361" },
    { currency: "XYZ" },
  ];
  for (const invalid of cases) {
    assert.equal(parseLoanDraft({ ...DEFAULT_DRAFT, ...invalid }).ok, false, JSON.stringify(invalid));
  }
});

test("rejects a balloon larger than the amount financed before the domain has to throw", () => {
  // Regression guard: this configuration used to pass validation, throw inside compareTerms,
  // and unmount the application. It must now surface as a field error on the balloon input.
  const result = parseLoanDraft({ ...DEFAULT_DRAFT, balloonPayment: "999999" });

  assert.equal(result.ok, false);
  assert.match(result.errors.balloonPayment ?? "", /cannot exceed the amount financed/i);
  assert.equal(parseLoanDraft({ ...DEFAULT_DRAFT, balloonPayment: "44292" }).ok, true);
});

test("compares terms without throwing when the amount financed is zero", () => {
  // A cash purchase (100% down payment) makes every total zero. Comparison must still produce
  // rows, and callers must be able to derive bar widths without dividing by zero.
  for (const draft of [
    { ...DEFAULT_DRAFT, downPayment: "55365" },
    { ...DEFAULT_DRAFT, downPaymentType: "percentage" as const, downPayment: "100" },
  ]) {
    const parsed = parseLoanDraft(draft);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;

    const rows = compareTerms(parsed.value);
    assert.ok(rows.length > 0);
    const peak = rows.reduce((max, row) => row.totalRepayment.minor > max ? row.totalRepayment.minor : max, 0n);
    assert.equal(peak, 0n);
    assert.doesNotThrow(() => rows.map((row) => peak > 0n ? Number((row.totalRepayment.minor * 10_000n) / peak) : 0));
  }
});

test("flat-rate extra payments shorten the payoff and end recurring fees early", () => {
  const fees = [{ id: "admin", name: "Monthly admin", amount: "50", treatment: "monthly" as const }];
  const baseline = parseLoanDraft({ ...DEFAULT_DRAFT, fees });
  const accelerated = parseLoanDraft({ ...DEFAULT_DRAFT, fees, additionalMonthlyPayment: "500" });
  assert.equal(baseline.ok && accelerated.ok, true);
  if (!baseline.ok || !accelerated.ok) return;

  const slow = calculateLoan(baseline.value);
  const fast = calculateLoan(accelerated.value);

  // Flat interest is contractually fixed, so only the fee-bearing period can shrink.
  assert.equal(fast.totalInterest.minor, slow.totalInterest.minor);
  assert.ok(fast.recurringFeesTotal.minor < slow.recurringFeesTotal.minor);
  assert.ok(fast.totalRepayment.minor < slow.totalRepayment.minor);
  assert.ok(fast.estimatedMonthlyOutflow.minor > slow.estimatedMonthlyOutflow.minor);
});

test("numeric input cleaning never rewrites a value into a different number", () => {
  // Stripping unexpected characters turned "1e5" into 15 and reported no problem at all.
  assert.equal(normalizeNumericInput("1e5"), "1e5");
  assert.equal(parseLoanDraft({ ...DEFAULT_DRAFT, vehiclePrice: "1e5" }).ok, false);

  // Decoration that cannot change the value is still removed.
  assert.equal(normalizeNumericInput("AED 55 365"), "55365");
  assert.equal(normalizeNumericInput("$1,000"), "1,000");
  assert.equal(normalizeNumericInput("55365"), "55365");
});
