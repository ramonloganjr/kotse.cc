export const POLICY_VERSION = "1.2.0";
export const POLICY_LAST_UPDATED = "20 August 2026";
export const POLICY_LAST_UPDATED_ISO = "2026-08-20";

export type PolicySlug = "terms" | "privacy" | "disclaimer";

export interface PolicySection {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
  readonly note?: string;
}

export interface PolicyDocument {
  readonly slug: PolicySlug;
  readonly title: string;
  readonly eyebrow: string;
  readonly summary: string;
  readonly effectiveNotice: string;
  readonly sections: readonly PolicySection[];
}

const terms: PolicyDocument = {
  slug: "terms",
  title: "Terms of Use",
  eyebrow: "Legal terms",
  summary: "These Terms explain the rules for accessing and using Car Loan Finance Estimator, including its calculations, comparisons, simulations, saved scenarios, and exported reports.",
  effectiveNotice: "By accessing or using Kotse, you agree to these Terms. If you do not agree, do not use the application.",
  sections: [
    {
      id: "scope-and-acceptance",
      title: "Scope and acceptance",
      paragraphs: [
        "Car Loan Finance Estimator, referred to as Kotse, is a general-purpose vehicle financing estimation tool. These Terms apply to the website, installable application, offline features, calculation engine, scenario tools, amortization schedules, and exports made available through Kotse.",
        "In these Terms, the operator means the person or entity that publishes the particular Kotse deployment you are using. References to Kotse also include the application owner, developer, contributors, distributors, and licensors where the context requires.",
        "You may use Kotse only if you have legal capacity to accept these Terms. If you use Kotse for a business or another person, you confirm that you have authority to act for them and that they also accept these Terms.",
      ],
    },
    {
      id: "informational-service",
      title: "Informational service only",
      paragraphs: [
        "Kotse provides estimates and comparison tools for informational and educational purposes only. Kotse does not provide financial, lending, credit, legal, tax, accounting, insurance, investment, dealership, or other professional advice.",
        "Kotse is not a bank, lender, credit broker, financial adviser, insurer, dealership, credit bureau, or government authority. Using Kotse does not create an adviser-client, lender-borrower, fiduciary, agency, or other professional relationship. Kotse does not submit applications, obtain credit reports, assess creditworthiness, approve financing, negotiate with providers, or make decisions that produce legal or financial effects for you.",
      ],
      note: "Do not make a purchase, borrowing, refinancing, settlement, or contractual decision solely from a Kotse result.",
    },
    {
      id: "calculations-and-outputs",
      title: "Calculations, estimates, and exports",
      paragraphs: [
        "Results depend entirely on the values and assumptions supplied by you. A mathematically correct calculation can still differ from a lender quotation because a provider may use different compounding periods, day-count conventions, payment dates, rounding methods, fee treatments, insurance pricing, taxes, rebates, settlement rules, eligibility criteria, or regulatory disclosures.",
        "A flat annual rate is not the same as APR, effective annual rate, or a reducing-balance rate. Kotse does not silently convert a flat rate into APR. Any effective rate shown is limited to the stated model and must not be treated as a provider's legally required APR or equivalent disclosure.",
        "PDF, PNG, JPEG, and print-ready reports reproduce application-generated estimates. An export is not a quotation, offer, approval, commitment, contract, account statement, or evidence that a lender will provide financing on the displayed terms. Branding and professional presentation do not change the informational status of an export.",
      ],
      bullets: [
        "Check every input, formula assumption, currency, rate, fee, term, and repayment amount before relying on a result.",
        "Obtain and review the provider's current written quotation, disclosure documents, and final contract.",
        "Ask an appropriately qualified professional about legal, tax, accounting, or financial consequences that apply to you.",
      ],
    },
    {
      id: "acceptable-use",
      title: "Acceptable use",
      paragraphs: [
        "You may use Kotse for lawful personal or business estimation and comparison, including an authorized customer consultation. You must not misuse the application or interfere with other users, the service, or its security.",
      ],
      bullets: [
        "Do not use Kotse for fraud, deception, unlawful discrimination, unauthorized credit decisions, or any activity that violates applicable law or another person's rights.",
        "Do not represent a Kotse estimate or export as an official lender quotation, approval, regulated disclosure, or guaranteed financing offer.",
        "Do not introduce malicious code, probe for vulnerabilities without written authorization, bypass access or security controls, overload infrastructure, or disrupt service availability.",
        "Do not scrape, copy, reverse engineer, or redistribute protected application elements except as permitted by applicable law or an applicable open-source license.",
        "Do not remove or obscure attribution, proprietary notices, calculation warnings, or disclaimers from exports when doing so could mislead another person.",
      ],
    },
    {
      id: "user-responsibilities",
      title: "Your responsibilities",
      paragraphs: [
        "You are responsible for the accuracy, completeness, and lawfulness of information you enter, for securing your device and exported files, and for deciding whether Kotse is suitable for your purpose. Do not enter another person's confidential or personal information unless you are authorized to do so.",
        "Saved scenarios are stored in your browser. Anyone with access to your browser profile or device may be able to view them. You are responsible for deleting local records and shared exports when they are no longer needed and for using appropriate device, file, and transmission security.",
      ],
    },
    {
      id: "intellectual-property",
      title: "Intellectual property and permitted license",
      paragraphs: [
        "Kotse is an open source initiative. The application source code is licensed under the MIT License, subject to its included copyright and permission notice. Project documentation and original informational content specifically identified by the project are licensed under the Creative Commons Attribution 4.0 International License, also known as CC BY 4.0.",
        "CC BY 4.0 reuse requires appropriate credit, a link to the license, and an indication of whether changes were made. The MIT and CC BY 4.0 licenses apply only to the materials within their stated scopes. Third-party software, fonts, icons, names, and other materials remain governed by their respective licenses and notices.",
        "Subject to these Terms, the operator grants you a limited, revocable, non-exclusive, non-transferable license to access and use the application for its intended purpose. You may download, print, and share your own calculation exports, provided you do not use them deceptively or imply endorsement, approval, or authorship by a financial institution.",
        "The open source and content licenses do not grant permission to use the Kotse name, logo, or trade dress as the identity of another product or service unless expressly stated in writing. They also do not remove calculation warnings, export disclaimers, privacy obligations, or third-party rights.",
      ],
    },
    {
      id: "third-parties",
      title: "Third-party services and content",
      paragraphs: [
        "A deployment may rely on hosting, content delivery, browser, operating system, app store, or security providers. Links or references to banks, dealerships, regulators, or other third parties are provided for convenience and do not imply endorsement or control.",
        "Third parties operate under their own terms and privacy practices. Kotse is not responsible for their availability, decisions, quotations, content, security, or conduct. Review their terms before providing information or entering a transaction.",
      ],
    },
    {
      id: "availability-and-changes",
      title: "Availability, updates, and termination",
      paragraphs: [
        "Kotse may be updated, corrected, suspended, limited, or discontinued at any time. Offline availability depends on browser support, installed assets, cache state, device storage, and prior successful loading. No uninterrupted, error-free, or permanently available service is promised.",
        "The operator may restrict access where reasonably necessary to protect the service, comply with law, investigate abuse, or address security and operational risks. Features, supported currencies, formulas, and output formats may change. Review the version and assumptions shown in the application and any export.",
      ],
    },
    {
      id: "warranty-disclaimer",
      title: "Warranty disclaimer",
      paragraphs: [
        "To the fullest extent permitted by applicable law, Kotse is provided on an as-is and as-available basis. No express or implied warranty is made regarding merchantability, fitness for a particular purpose, title, non-infringement, accuracy, completeness, timeliness, security, availability, or results.",
        "Nothing in these Terms excludes a warranty, right, or remedy that cannot lawfully be excluded. Some jurisdictions do not allow certain exclusions, so parts of this section may not apply to you.",
      ],
    },
    {
      id: "liability",
      title: "Limitation of liability",
      paragraphs: [
        "To the fullest extent permitted by applicable law, Kotse and its operator, owner, developer, contributors, distributors, licensors, and service providers will not be liable for indirect, incidental, special, exemplary, punitive, or consequential loss, or for loss of profit, opportunity, savings, data, goodwill, financing, or use, arising from or connected with the application or any result, export, interruption, or third-party service.",
        "Kotse is not responsible for losses caused by inaccurate inputs, omitted costs, changes in lender terms, reliance on estimates, unauthorized device access, user-modified exports, or a provider's lending or contractual decision. Nothing limits liability for fraud, willful misconduct, death or personal injury caused by negligence, or any other liability that applicable law does not permit to be limited.",
      ],
    },
    {
      id: "applicable-law",
      title: "Applicable law and disputes",
      paragraphs: [
        "Applicable law and the available courts or dispute processes can depend on the operator's place of establishment, the deployment channel, your location, and mandatory consumer or data-protection rules. These Terms do not displace rights that cannot lawfully be waived.",
        "Before starting formal proceedings, you and the operator should attempt in good faith to resolve the issue through the support or legal contact published for the deployment. Nothing prevents either party from seeking urgent relief or using a regulator, court, or complaint process available under applicable law.",
      ],
    },
    {
      id: "revisions-and-contact",
      title: "Policy revisions and contact",
      paragraphs: [
        "The operator may revise these Terms to reflect product, legal, security, or operational changes. The version and Last Updated date identify the current text. Material changes should be presented through the application or deployment channel before or when they take effect, where reasonably practicable or legally required.",
        "For legal or support questions, use the operator contact published by the website host, app store listing, organization, or distribution channel through which you received Kotse. This application release does not include an account system or an in-app support submission form.",
      ],
    },
  ],
};

const privacy: PolicyDocument = {
  slug: "privacy",
  title: "Privacy Policy",
  eyebrow: "Privacy and data",
  summary: "This Policy explains what information Kotse handles, where it is stored, why it is used, how long it may remain, and what choices may be available to you.",
  effectiveNotice: "Kotse is designed to minimize data collection. Core calculations run in your browser and do not require an account.",
  sections: [
    {
      id: "scope-and-roles",
      title: "Scope and responsible party",
      paragraphs: [
        "This Privacy Policy applies to the Kotse application, its local storage features, offline functionality, and application-generated exports. The operator of the deployment you use is responsible for any personal data it receives or controls through that deployment. A host, app store, employer, or distributor may separately process information under its own privacy notice.",
        "Kotse does not claim that one privacy law applies to every user or deployment. Rights and obligations vary by location and context. This Policy describes the current product behavior and general data-protection principles without representing that the application or operator holds a certification or universal compliance status.",
      ],
    },
    {
      id: "information-handled",
      title: "Information handled by Kotse",
      paragraphs: [
        "Kotse handles information you enter to calculate or compare vehicle financing. This may include vehicle price, currency, down payment, rates, term, fees, insurance, registration charges, balloon payment, additional payment, dealer quote, target payment, and a scenario name that you choose.",
        "Professional workspaces also provide optional fields for a customer reference, estimate reference, vehicle year, make, model, trim, stock or listing reference, organization, representative, and market or country. These details identify a saved scenario or export and do not affect the financial calculation.",
        "The current application code does not require an actual customer name, email address, telephone number, government identifier, bank credentials, payment card, precise location, contacts, or credit report. Use initials or a non-sensitive consultation reference where possible. Do not enter government, bank, credit, health, identity, or other sensitive information in any free-text field.",
      ],
      bullets: [
        "Calculation inputs are processed in browser memory to produce results.",
        "Saved scenarios include a generated identifier, your chosen scenario name, financing inputs, optional workspace context, and an updated timestamp. Up to 12 scenarios are stored in browser local storage.",
        "The selected audience workspace and light or dark theme are stored in browser local storage.",
        "Up to 10 recent client error records may be stored in session storage. Each record is limited to an error scope, a shortened technical message, and a timestamp. It is intended for local troubleshooting and is not transmitted by the application code.",
        "The service worker and browser Cache Storage retain the application shell and static assets needed for offline use. Saved financing scenarios are not placed in Cache Storage.",
      ],
    },
    {
      id: "server-and-device-data",
      title: "Device, network, and hosting data",
      paragraphs: [
        "When you request the website, normal internet infrastructure may process technical data such as IP address, request time, requested URL, response status, browser or device information, referrer, and security events. This data may appear in short-term hosting, content delivery, firewall, or server logs even though Kotse does not use it to perform the calculation.",
        "The exact provider, log content, location, and retention period depend on the deployed environment and should be disclosed by that operator or hosting provider. The application code does not create a user account or combine financing inputs with a server-side user profile.",
      ],
    },
    {
      id: "purposes-and-bases",
      title: "Purposes and lawful grounds",
      paragraphs: [
        "Information is handled only as reasonably necessary to deliver requested calculations, identify and store user-selected scenarios, remember workspace and theme settings, generate exports, provide offline functionality, diagnose client errors, secure and operate the service, comply with law, and establish or defend legal claims.",
        "Where a legal basis is required, a deployment may rely on performance of a requested service or contract, legitimate interests in providing and securing the service, compliance with legal obligations, or consent where the law requires it. The appropriate basis depends on the operator, deployment, data, and jurisdiction. Kotse does not treat acceptance of the Terms as blanket consent for unrelated data use.",
      ],
    },
    {
      id: "local-storage-cookies",
      title: "Local storage, cache, and cookies",
      paragraphs: [
        "Kotse uses browser local storage for saved scenarios, audience workspace preference, and theme preference, session storage for limited client diagnostics, and Cache Storage for offline assets. These technologies are functional and not used by the application code for behavioral advertising or cross-site tracking.",
        "The current application code does not set analytics or advertising cookies and does not include third-party analytics. A hosting or security provider may use strictly necessary cookies or similar technologies at the infrastructure layer. If a deployment later adds analytics, advertising, embedded media, or non-essential cookies, its operator must update this Policy and provide any notice or choice required by applicable law before enabling them.",
      ],
      note: "You can remove local Kotse data through the application's scenario controls or your browser's site-data settings. Clearing site data may remove scenarios, preferences, diagnostics, cached assets, and offline access.",
    },
    {
      id: "sharing-and-sale",
      title: "Sharing, disclosure, and sale",
      paragraphs: [
        "The current application code does not transmit calculation inputs or saved scenarios to Kotse servers, data brokers, advertisers, lenders, dealerships, or analytics providers. It does not sell personal data or share it for cross-context behavioral advertising.",
        "Technical request data may be processed by hosting, content delivery, security, and infrastructure providers acting for the deployment. Information may also be disclosed where required by law, to protect rights and service security, during a legitimate business transfer subject to appropriate safeguards, or at your direction. If you download or share an export, you choose the recipient and transmission method.",
      ],
    },
    {
      id: "retention",
      title: "Retention and deletion",
      paragraphs: [
        "Calculation inputs and optional workspace context that are not saved generally remain in browser memory for the session. Saved scenarios, audience workspace preference, and theme preference remain in local storage until you delete them, clear site data, reset the browser profile, uninstall associated site data, or browser behavior removes them. Session diagnostics generally remain until session storage is cleared or the browsing session ends. Cached assets remain until cache version replacement, eviction, uninstallation, or site-data deletion.",
        "Infrastructure log retention is controlled by the deployment operator and its providers. Logs should be limited to what is necessary for security, reliability, legal obligations, and troubleshooting, then deleted or anonymized under the applicable retention settings. This application cannot promise a specific server-log period without deployment-specific configuration.",
      ],
    },
    {
      id: "security",
      title: "Security",
      paragraphs: [
        "Kotse uses input validation, bounded data structures, same-origin security headers, local-first storage, no browser-exposed secrets, safe report templates, and restricted service-worker caching. These controls reduce risk but cannot guarantee absolute confidentiality, integrity, or availability.",
        "Protect your device, browser profile, operating-system account, backups, and exported files. Avoid saving sensitive personal information in scenario names or consultation fields. If you share an export, use a transmission method and access controls appropriate for its contents.",
      ],
    },
    {
      id: "rights-and-choices",
      title: "Your rights and choices",
      paragraphs: [
        "Depending on applicable law, you may have rights to information, access, correction, deletion, restriction, objection, portability, withdrawal of consent, and complaint to a competent data-protection authority. These rights may have conditions, exceptions, and identity-verification requirements.",
        "For data stored only on your device, the operator usually cannot access, identify, correct, export, or delete it remotely. You can review or delete scenarios in Kotse and can use browser controls to inspect or clear local storage, session storage, Cache Storage, and service-worker registrations.",
        "For personal data controlled by a deployment operator, submit a request through the privacy or support contact published by the website host, app store listing, organization, or distribution channel. The operator should respond according to the law that applies to it. You may also contact the competent supervisory or data-protection authority where applicable.",
      ],
    },
    {
      id: "automated-decisions",
      title: "Automated decisions and profiling",
      paragraphs: [
        "Kotse performs deterministic arithmetic using values you provide. It does not access a credit report, infer creditworthiness, profile users for marketing, or make a lending, eligibility, pricing, or approval decision. Results do not produce legal effects and are not sent to a lender by the current application code.",
      ],
    },
    {
      id: "international-and-third-party",
      title: "International processing and third parties",
      paragraphs: [
        "Local calculations and scenarios remain on your device unless you choose to export or share them. Technical request data may be processed in countries where the deployment operator or its infrastructure providers operate. Where required, the operator is responsible for using a lawful transfer mechanism and appropriate safeguards.",
        "Links to external providers and any app store, browser, operating system, or hosting platform are governed by their own privacy notices. Review those notices before providing personal data.",
      ],
    },
    {
      id: "children",
      title: "Children",
      paragraphs: [
        "Kotse is a general vehicle-financing information tool and is not directed to children. The application does not knowingly request child-specific information. A parent or guardian should supervise use by anyone who cannot legally enter financing arrangements or understand the consequences of financial decisions.",
      ],
    },
    {
      id: "changes-and-contact",
      title: "Changes and contact",
      paragraphs: [
        "This Policy may be revised when product behavior, providers, legal requirements, or privacy practices change. The version and Last Updated date identify the current text. A deployment should provide appropriate notice of material changes where reasonably practicable or legally required.",
        "For privacy questions or rights requests, use the operator contact published by the website host, app store listing, organization, or distribution channel through which you received Kotse. This release does not provide an account system or central in-app request form, and the application developer may not receive information held only by a separate deployment operator.",
      ],
    },
  ],
};

const disclaimer: PolicyDocument = {
  slug: "disclaimer",
  title: "Financial Disclaimer",
  eyebrow: "Important information",
  summary: "Kotse helps you explore vehicle-financing scenarios. It does not replace a lender quotation, regulated disclosure, professional review, or the final contract.",
  effectiveNotice: "Every calculation and application-generated output is an estimate for informational and comparison purposes only.",
  sections: [
    {
      id: "no-advice",
      title: "No financial or professional advice",
      paragraphs: [
        "Kotse does not provide financial, lending, credit, legal, tax, accounting, insurance, investment, dealership, or other professional advice. It does not recommend a vehicle, lender, product, rate, term, down payment, balloon payment, refinancing strategy, or early-settlement decision.",
        "General educational explanations, affordability tools, warnings, comparisons, and visualizations are not personalized recommendations. Consider your income, expenses, emergency savings, other debts, risk tolerance, legal obligations, and local rules, and consult appropriately qualified professionals where needed.",
      ],
    },
    {
      id: "estimate-boundaries",
      title: "Estimate boundaries",
      paragraphs: [
        "Kotse calculates from the inputs and method you select. Results can differ from actual financing because providers may use different timing, compounding, daily accrual, day-count conventions, first-payment dates, payment allocation, rounding, residual treatment, fee capitalization, taxes, rebates, promotional conditions, or regulatory formulas.",
        "Displayed figures do not account for every possible cost. Unless you explicitly enter them and select the correct treatment, results may exclude processing, bank and dealer fees, insurance, registration, valuation, documentation, taxes, add-ons, maintenance, penalties, late fees, returned-payment fees, settlement charges, and other ownership or financing costs.",
      ],
    },
    {
      id: "rates-and-apr",
      title: "Interest rates, APR, and effective rates",
      paragraphs: [
        "A flat annual interest rate applies interest to the original financed amount for the stated term. It is not equivalent to a reducing-balance interest rate, APR, annual percentage rate of charge, effective annual rate, or any jurisdiction-specific regulatory measure.",
        "A reducing-balance estimate uses the periodic assumptions stated in the calculation explanation. Any effective rate shown is a mathematical output of that model and excludes fees unless expressly stated. It is not necessarily the APR or disclosure a lender must provide under applicable law.",
      ],
    },
    {
      id: "affordability-and-comparisons",
      title: "Affordability, scenarios, and comparisons",
      paragraphs: [
        "A target-payment result, maximum vehicle price, down-payment optimizer, term comparison, dealer quotation comparison, or loan-to-value ratio is a mathematical scenario, not an assessment of affordability or suitability. Lower monthly payments can increase total financing cost, and a larger down payment can reduce cash available for other needs.",
        "Comparisons are meaningful only when their assumptions and included costs are comparable. A difference shown against a dealer or lender quotation does not establish that either figure is correct, complete, cheaper, or more suitable.",
      ],
    },
    {
      id: "settlement-and-extra-payments",
      title: "Early settlement, extra payments, and balloon payments",
      paragraphs: [
        "Early-settlement and extra-payment tools model the loan balance under the selected assumptions. Actual providers may apply notice periods, lockouts, prepayment penalties, administrative charges, rebate formulas, minimum payment rules, or a different allocation order.",
        "A balloon or final payment can materially reduce regular installments while leaving a substantial amount due at maturity. Kotse does not determine whether you will be able to refinance or pay that amount, and it does not guarantee that a lender will permit the modeled structure.",
      ],
    },
    {
      id: "currency-and-conversion",
      title: "Currency and conversion",
      paragraphs: [
        "Currency formatting follows configured ISO 4217 minor-unit rules. Rounding can cause the final installment to differ from earlier installments so the modeled schedule closes without a residual balance.",
        "If a deployment later displays currency conversion, the conversion is separate from the financing calculation. Foreign-exchange rates can change, and provider spreads, fees, timestamps, and settlement rules can produce different amounts. Do not treat a displayed conversion as an executable rate or guaranteed exchange value.",
      ],
    },
    {
      id: "exports-and-sharing",
      title: "Exports and sharing",
      paragraphs: [
        "PDF, PNG, JPEG, and print-ready reports are structured copies of application-generated estimates. They are not lender-issued documents, approvals, commitments, contracts, invoices, account statements, or regulated disclosures.",
        "Verify an export immediately before using or sharing it. The person who shares an export is responsible for its context, security, recipient, accessibility, and any later modification. Kotse branding does not authenticate user-entered data or third-party quotations.",
      ],
    },
    {
      id: "accuracy-and-availability",
      title: "Accuracy, security, and availability",
      paragraphs: [
        "Kotse is engineered for deterministic calculations, explicit monetary rounding, validation, and auditability, but no software, formula implementation, browser, device, or dataset is guaranteed to be free of errors or interruptions. Product updates may change supported features, assumptions, or presentation.",
        "A calculation identifier helps distinguish outputs but does not provide cryptographic certification, regulatory validation, lender verification, or a guarantee that a report has not been altered after export.",
      ],
    },
    {
      id: "independent-verification",
      title: "Independent verification required",
      paragraphs: [
        "Before committing, independently verify the vehicle cash price, deposit, financed amount, interest method, nominal rate, APR or equivalent disclosure, payment dates, term, all fees, insurance, registration, taxes, early-settlement terms, default consequences, total repayment, eligibility, and approval conditions with the relevant financial institution or authorized provider.",
        "Read the final quotation and contract in full. If a Kotse result conflicts with provider documents, do not assume Kotse controls. Ask the provider to explain the discrepancy and obtain professional advice where appropriate.",
      ],
      note: "Actual terms depend on the lender, dealership, jurisdiction, product, vehicle, and borrower eligibility.",
    },
    {
      id: "liability-and-rights",
      title: "Liability and mandatory rights",
      paragraphs: [
        "To the fullest extent permitted by applicable law, the operator, owner, developer, contributors, distributors, licensors, and service providers are not responsible for losses arising from reliance on an estimate, omitted or inaccurate input, changed provider term, unavailable service, user-modified export, or a third party's decision or conduct.",
        "This Disclaimer does not exclude liability or consumer rights that cannot lawfully be excluded. The Terms of Use contain additional warranty and liability provisions and should be read with this Disclaimer and the Privacy Policy.",
      ],
    },
    {
      id: "updates-and-contact",
      title: "Updates and questions",
      paragraphs: [
        "This Disclaimer may be updated as calculations, products, or legal requirements change. The version and Last Updated date identify the current text.",
        "For questions about a particular financing product, contact the lender or authorized provider. For questions about Kotse, use the operator contact published by the website host, app store listing, organization, or distribution channel through which you received the application.",
      ],
    },
  ],
};

export const POLICIES: Readonly<Record<PolicySlug, PolicyDocument>> = {
  terms,
  privacy,
  disclaimer,
};

export function getPolicy(slug: PolicySlug): PolicyDocument {
  return POLICIES[slug];
}
