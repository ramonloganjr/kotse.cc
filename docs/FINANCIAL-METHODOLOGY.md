# Financial methodology

## Monetary representation and rounding

Every amount is stored as a `bigint` count of ISO 4217 minor units. AED 44,292.00 is stored as `4,429,200`, while KWD 1.235 is stored as `1,235`. User decimals are parsed as text and never pass through IEEE-754 floating point for financial calculation.

The default rounding rule is **round half-up** at the currency minor-unit boundary. Rates use a fixed scale of 1,000,000,000. Amortization rounds each period’s interest to minor units, then derives scheduled principal from the contractual installment. Extra principal and balloon principal remain separate schedule components. The last row is adjusted to the exact remaining scheduled principal and any contractual balloon, guaranteeing a zero maturity balance.

Every reducing-balance row satisfies both reconciliation identities:

`Scheduled payment = Scheduled principal + Interest`

`Closing balance = Opening balance − Scheduled principal − Extra principal − Balloon principal`

## Principal

`Base principal = Vehicle price − Down payment`

`Amount financed = Base principal + Financed fees`

Percentage down payments are applied to the vehicle price using the same fixed-scale ratio and currency rounding. Upfront fees do not enter principal. Monthly fees are shown as cash-flow additions, not interest-bearing principal.

## Flat annual rate

`Total interest = Principal × Annual flat rate × Term months ÷ 12`

`Monthly installment = (Principal + Total interest − Balloon) ÷ Term months`

The final balloon remains due at maturity. The displayed regular installment is rounded to the currency minor unit and the final scheduled installment is explicitly reconciled so that regular installments, the final installment, and the balloon equal principal plus flat interest exactly. A flat rate is never labeled or treated as APR. Extra monthly payments do not silently change contractual flat interest because lender settlement practices vary.

## Reducing balance

For monthly rate `r`, principal `P`, months `n`, and balloon `B`:

`Payment = (P − B/(1+r)^n) × r(1+r)^n / ((1+r)^n − 1)`

At 0%, the implementation uses `(P − B) ÷ n` and never enters the formula’s zero denominator. The power expression is evaluated as a rational BigInt numerator/denominator. Total interest is the sum of the rounded schedule rows, not an independently rounded estimate.

The reducing-balance engine is a **monthly-period model**: it assumes twelve equal periodic rates per nominal year and payments on scheduled monthly boundaries. Its displayed effective annual rate is `(1 + nominal rate ÷ 12)^12 − 1`, excludes fees, and is not labeled APR/APRC. It does not model actual calendar days, payment-date drift, or lender-specific day-count conventions. For example, UAE Central Bank rules state that personal and car-loan interest uses reducing balances based on average daily outstanding balances and a 365-day year; an actual lender quotation may therefore differ from this monthly estimate.

Extra payments reduce principal after the scheduled principal for a period. They may shorten the schedule and reduce total interest. The early-settlement view reports remaining principal only and explicitly excludes lender-specific settlement charges.

## Fees, totals, and interpretation

- **Financed:** added to principal and may accrue interest.
- **Upfront:** added to cash required upfront.
- **Monthly:** added to monthly cash outflow and charged for each modeled payment period. When reducing-balance extra payments shorten payoff, recurring fees stop with the final modeled payment.
- **Effective financing cost:** total interest plus all configured fees.
- **Loan-to-value:** base principal divided by vehicle price.

`Total repayment` is the modeled loan cash flow, including recurring fees and balloon/extra payments where applicable; upfront cash is displayed separately. `Total fees` is a cost-composition value and includes financed, upfront, and recurring fees, so financed fees must not be added to total repayment a second time.

## Regression examples

The independently verified flat fixture uses AED 44,292 principal, 3.59% flat rate, and 60 months: interest AED 7,950.41, regular installment AED 870.71, and rounding-adjusted final installment AED 870.52. The reducing-balance fixture uses 100,000 principal, 6% nominal annual rate, and 12 months: regular installment 8,606.64, final installment 8,606.69, and schedule-derived interest 3,279.73. Automated tests also cover 0%, common/custom terms, down-payment variants, three-decimal currencies, fees, balloons, extra payments, maturity residuals, and invalid values.

## Assumptions and exclusions

No exchange-rate conversion is performed. APR is not inferred from a flat rate. There is no single calculation convention that overrides a jurisdiction or contract: taxes, lender-specific day-count conventions, grace periods, late charges, declining insurance values, early-settlement rebates, and regulatory APR disclosures require the lender’s exact cash flows and contract and are outside this estimate.

## Reference anchors

- [SIX ISO 4217 maintenance agency](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html) for currency codes and minor-unit metadata.
- [UAE Central Bank Article 6 — Computation of Interest](https://rulebook.centralbank.ae/en/rulebook/article-6-computation-interest) for the UAE reducing-balance, 365-day, and effective-rate disclosure convention.
- [Consumer Financial Protection Bureau — auto-loan key terms](https://www.consumerfinance.gov/consumer-tools/auto-loans/answers/key-terms/) for the distinction between interest rate, APR, principal, amortization, and total cost.
