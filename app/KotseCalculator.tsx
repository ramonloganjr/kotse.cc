"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode, type CSSProperties, type Ref } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon,
  Alert02Icon,
  Analytics01Icon,
  ArrowDown01Icon,
  ArrowRight01Icon,
  Building03Icon,
  Calculator01Icon,
  Calendar03Icon,
  CalendarClockIcon,
  Cancel01Icon,
  Car01Icon,
  CheckmarkCircle02Icon,
  CleanIcon,
  InformationCircleIcon,
  Invoice03Icon,
  Layers01Icon,
  Layers02Icon,
  MoneyReceiveCircleIcon,
  MoreHorizontalIcon,
  ShieldKeyIcon,
  Target03Icon,
} from "@hugeicons/core-free-icons";
import { createClearedLoanDraft, DEFAULT_DRAFT, normalizeNumericInput, parseLoanDraft, type LoanDraft } from "@/lib/application/loan-schema";
import {
  FINANCING_AUDIENCES,
  FINANCING_WORKSPACE_PROFILES,
  createEmptyFinancingWorkspace,
  formatWorkspaceVehicle,
  hasWorkspaceContext,
  updateFinancingWorkspace,
  type FinancingWorkspaceDraft,
} from "@/lib/application/financing-workspace";
import { maximumVehiclePriceForPayment, requiredDownPaymentForTarget } from "@/lib/domain/affordability";
import { calculateLoan } from "@/lib/domain/calculator";
import { compareTerms } from "@/lib/domain/comparison";
import { CURRENCIES } from "@/lib/domain/currency";
import type { FormulaAudit, LoanCalculation } from "@/lib/domain/loan";
import { formatMoney, Money } from "@/lib/domain/money";
import { formatScaledPercentage } from "@/lib/domain/rate";
import { en } from "@/lib/i18n/en";
import { reportClientError } from "@/lib/infrastructure/observability";
import { exportImage, exportPdf, printReport } from "@/lib/infrastructure/report";
import { loadAudiencePreference, loadScenarios, safeScenarioName, saveAudiencePreference, saveScenarios, type StoredScenario } from "@/lib/infrastructure/storage";
import { reportMeaningfulPwaInteraction } from "@/lib/infrastructure/pwa-install";
import { AppFooter } from "./AppFooter";
import { ThemeToggle } from "./ThemeToggle";
import { InstallAppButton } from "./pwa/PwaInstallProvider";

type View = "calculator" | "compare" | "schedule" | "scenarios";

interface FormSnapshot {
  readonly draft: LoanDraft;
  readonly workspace: FinancingWorkspaceDraft;
  readonly targetPayment: string;
  readonly dealerQuote: string;
  readonly settlementMonth: number;
  readonly scheduleMode: "monthly" | "annual";
  readonly scenarioName: string;
  readonly advancedOpen: boolean;
  readonly consultationOpen: boolean;
  readonly validationVisible: boolean;
}

interface SnackbarNotice {
  readonly message: string;
  readonly action?: "undo-clear";
}

function AppIcon({ icon, size = 20, strokeWidth = 1.8 }: {
  readonly icon: IconSvgElement;
  readonly size?: number;
  readonly strokeWidth?: number;
}) {
  return <HugeiconsIcon className="app-icon" icon={icon} size={size} strokeWidth={strokeWidth} aria-hidden="true" focusable="false" />;
}

function updateDraft<K extends keyof LoanDraft>(draft: LoanDraft, key: K, value: LoanDraft[K]): LoanDraft {
  return { ...draft, [key]: value };
}

function FieldError({ message }: { readonly message?: string }) {
  return message ? <span className="field-error" role="alert">{message}</span> : null;
}

function SelectControl({ id, value, describedBy, invalid = false, children, onChange }: {
  readonly id: string;
  readonly value: string;
  readonly describedBy?: string;
  readonly invalid?: boolean;
  readonly children: ReactNode;
  readonly onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <span className="select-control">
      <select
        id={id}
        className={value ? undefined : "select-placeholder"}
        value={value}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={onChange}
      >
        {children}
      </select>
      <AppIcon icon={ArrowDown01Icon} size={18} strokeWidth={1.8} />
    </span>
  );
}

function MoneyField({ id, label, value, currency, error, help, inputRef, onChange }: {
  readonly id: string; readonly label: string; readonly value: string; readonly currency: string;
  readonly error?: string; readonly help?: string; readonly inputRef?: Ref<HTMLInputElement>;
  readonly onChange: (value: string) => void;
}) {
  const descriptionId = `${id}-description`;
  return (
    <label className={`field ${error ? "invalid" : ""}`} htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="field-control"><b>{currency || "ISO"}</b><input ref={inputRef} id={id} value={value} inputMode="decimal" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={help || error ? descriptionId : undefined} onChange={(event) => onChange(normalizeNumericInput(event.target.value))} /></span>
      <span id={descriptionId}>{error ? <FieldError message={error} /> : help ? <small>{help}</small> : null}</span>
    </label>
  );
}

function PercentField({ id, label, value, error, onChange }: {
  readonly id: string; readonly label: string; readonly value: string; readonly error?: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <label className={`field ${error ? "invalid" : ""}`} htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="field-control suffix"><input id={id} value={value} inputMode="decimal" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} onChange={(event) => onChange(normalizeNumericInput(event.target.value))} /><b>%</b></span>
      <span id={`${id}-error`}><FieldError message={error} /></span>
    </label>
  );
}

function TextField({ id, label, value, help, placeholder, inputMode, onChange }: {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly help?: string;
  readonly placeholder?: string;
  readonly inputMode?: "numeric" | "text";
  readonly onChange: (value: string) => void;
}) {
  const descriptionId = `${id}-description`;
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="field-control">
        <input
          id={id}
          value={value}
          inputMode={inputMode}
          autoComplete="off"
          placeholder={placeholder}
          aria-describedby={help ? descriptionId : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </span>
      {help && <small id={descriptionId}>{help}</small>}
    </label>
  );
}

function AuditDialog({ audit, onClose }: { readonly audit: FormulaAudit | null; readonly onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!audit) return;
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [audit, onClose]);
  if (!audit) return null;
  return (
    <div className="dialog-scrim" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="audit-dialog" role="dialog" aria-modal="true" aria-labelledby="audit-title">
        <div className="dialog-header"><div><p className="overline">HOW WAS THIS CALCULATED?</p><h2 id="audit-title">{audit.title}</h2></div><button ref={closeRef} className="icon-button" type="button" onClick={onClose} aria-label="Close calculation explanation"><AppIcon icon={Cancel01Icon} /></button></div>
        <div className="formula-card"><span>Formula</span><strong>{audit.formula}</strong></div>
        <dl className="audit-steps"><div><dt>Substituted values</dt><dd>{audit.substituted}</dd></div>{audit.intermediate.map((value) => <div key={value}><dt>Intermediate value</dt><dd>{value}</dd></div>)}<div><dt>Rounding methodology</dt><dd>{audit.rounding}</dd></div><div className="audit-result"><dt>Final result</dt><dd>{audit.result}</dd></div></dl>
      </section>
    </div>
  );
}

function CalculationEmpty({ errors, fresh = false }: { readonly errors: Readonly<Record<string, string>>; readonly fresh?: boolean }) {
  if (fresh) {
    return <aside className="result-card result-empty" aria-live="polite"><span className="empty-mark"><AppIcon icon={CleanIcon} size={27} /></span><h2>Ready for a new calculation</h2><p>Select a currency and enter new financing details to build an estimate.</p></aside>;
  }
  return <aside className="result-card result-empty" aria-live="polite"><span className="empty-mark"><AppIcon icon={Alert02Icon} size={27} /></span><h2>Complete the highlighted details</h2><p>{Object.values(errors)[0] ?? "Enter valid financing details to calculate your estimate."}</p></aside>;
}

function MiniDonut({ calculation }: { readonly calculation: LoanCalculation }) {
  const total = calculation.principal.minor + calculation.totalInterest.minor;
  const principalPercent = total === 0n ? 100 : Number((calculation.principal.minor * 10_000n) / total) / 100;
  return (
    <div className="allocation-card">
      <div className="donut" style={{ "--principal-share": `${principalPercent}%` } as CSSProperties} role="img" aria-label={`Principal ${principalPercent.toFixed(1)} percent; interest ${(100 - principalPercent).toFixed(1)} percent`}><span>{principalPercent.toFixed(0)}%<small>principal</small></span></div>
      <dl><div><dt><i className="swatch principal" /> Principal</dt><dd>{formatMoney(calculation.principal)}</dd></div><div><dt><i className="swatch interest" /> Interest</dt><dd>{formatMoney(calculation.totalInterest)}</dd></div></dl>
    </div>
  );
}

function ResultPanel({ calculation, workspace, onAudit, onSave, onNotify }: { readonly calculation: LoanCalculation; readonly workspace: FinancingWorkspaceDraft; readonly onAudit: (audit: FormulaAudit) => void; readonly onSave: () => void; readonly onNotify: (message: string) => void }) {
  const hasMonthlyAdditions = calculation.monthlyFees.minor > 0n || calculation.terms.additionalMonthlyPayment.minor > 0n;
  const workspaceProfile = FINANCING_WORKSPACE_PROFILES[workspace.audience];
  const vehicle = formatWorkspaceVehicle(workspace);
  const explain = (title: string) => {
    const match = calculation.audits.find((item) => item.title.includes(title));
    if (match) onAudit(match);
  };
  const runExport = (label: string, operation: () => void | Promise<void>) => {
    Promise.resolve()
      .then(operation)
      .then(() => onNotify(`${label} report ready.`))
      .catch((error: unknown) => {
        reportClientError(`export-${label.toLocaleLowerCase()}`, error);
        onNotify(`Unable to create the ${label} report. Please try again.`);
      });
  };
  return (
    <aside className="result-card" aria-live="polite">
      <div className="result-top"><div className="estimate-label"><span aria-hidden="true">●</span> Estimate, not approval or quotation</div><p>{en.estimatedPayment}</p><h2>{formatMoney(hasMonthlyAdditions ? calculation.estimatedMonthlyOutflow : calculation.monthlyInstallment)}</h2>{hasMonthlyAdditions && <small>Includes monthly fees and planned extra payments</small>}<button className="explain-link" type="button" onClick={() => explain("Monthly installment")}>How was this calculated? <AppIcon icon={ArrowRight01Icon} size={16} /></button></div>
      {workspaceProfile.professional && <section className="estimate-context-summary" aria-label="Current consultation context"><div><span>{workspaceProfile.shortLabel} workspace</span><strong>{workspace.organizationName || workspaceProfile.contextTitle}</strong></div>{hasWorkspaceContext(workspace) ? <dl>{workspace.customerReference && <div><dt>Customer</dt><dd>{workspace.customerReference}</dd></div>}{vehicle && <div><dt>Vehicle</dt><dd>{vehicle}</dd></div>}{workspace.estimateReference && <div><dt>Reference</dt><dd>{workspace.estimateReference}</dd></div>}</dl> : <p>Add optional consultation and vehicle details to identify saved scenarios and exported reports.</p>}</section>}
      <div className="cost-flow" aria-label="Financing breakdown"><button type="button" onClick={() => explain("Amount financed")}><span>Vehicle price</span><strong>{formatMoney(calculation.terms.vehiclePrice)}</strong></button><button type="button" onClick={() => explain("Amount financed")}><span>Down payment</span><strong>− {formatMoney(calculation.downPaymentAmount)}</strong></button><button type="button" className="emphasis" onClick={() => explain("Amount financed")}><span>Amount financed</span><strong>{formatMoney(calculation.principal)}</strong></button><button type="button" onClick={() => explain("interest")}><span>Total interest</span><strong>+ {formatMoney(calculation.totalInterest)}</strong></button><button type="button" onClick={() => explain("Total fees")}><span>All configured fees</span><strong>{formatMoney(calculation.totalFees)}</strong></button><button type="button" className="total" onClick={() => explain("Total repayment")}><span>Total loan repayment</span><strong>{formatMoney(calculation.totalRepayment)}</strong></button>{calculation.effectiveAnnualRateScaled !== null ? <button type="button" onClick={() => explain("Effective annual rate")}><span>Effective annual rate · fees excluded</span><strong>{formatScaledPercentage(calculation.effectiveAnnualRateScaled)}</strong></button> : <div><span>APR / effective rate</span><strong>Requires lender cash-flow convention</strong></div>}</div>
      <MiniDonut calculation={calculation} />
      <div className="result-actions"><button type="button" className="filled-button" onClick={onSave}><AppIcon icon={Add01Icon} size={18} /> {workspaceProfile.saveAction}</button><details className="export-menu"><summary className="tonal-button">Export estimate <AppIcon icon={ArrowDown01Icon} size={16} /></summary><div className="menu-popover"><button type="button" onClick={() => runExport("PDF", () => exportPdf(calculation, workspace))}>PDF report</button><button type="button" onClick={() => runExport("PNG", () => exportImage(calculation, "png", workspace))}>PNG image</button><button type="button" onClick={() => runExport("JPEG", () => exportImage(calculation, "jpeg", workspace))}>JPEG image</button><button type="button" onClick={() => runExport("Print-ready", () => printReport(calculation, workspace))}>Print-ready</button></div></details><p className="export-legal-copy">Reports are estimates, not lender quotations, approvals, or contracts. <a href="/disclaimer">Read the financial disclaimer</a>.</p></div>
    </aside>
  );
}

function NavButton({ view, active, icon, children, onSelect }: { readonly view: View; readonly active: boolean; readonly icon: IconSvgElement; readonly children: ReactNode; readonly onSelect: (view: View) => void }) {
  return <button type="button" className={active ? "active" : ""} aria-current={active ? "page" : undefined} onClick={() => onSelect(view)}><AppIcon icon={icon} size={19} />{children}</button>;
}

function BrandLogo() {
  return <span className="brand-logo" aria-hidden="true" />;
}

export function KotseCalculator() {
  const [draft, setDraft] = useState<LoanDraft>(DEFAULT_DRAFT);
  const [workspace, setWorkspace] = useState<FinancingWorkspaceDraft>(() => createEmptyFinancingWorkspace());
  const [view, setView] = useState<View>("calculator");
  const [audit, setAudit] = useState<FormulaAudit | null>(null);
  const [scenarios, setScenarios] = useState<readonly StoredScenario[]>(() =>
    typeof window === "undefined" ? [] : loadScenarios(),
  );
  const [scenarioName, setScenarioName] = useState("My financing plan");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<"monthly" | "annual">("monthly");
  const [settlementMonth, setSettlementMonth] = useState(24);
  const [targetPayment, setTargetPayment] = useState("900");
  const [dealerQuote, setDealerQuote] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [validationVisible, setValidationVisible] = useState(true);
  const [snackbar, setSnackbar] = useState<SnackbarNotice | null>(null);
  const saveInputRef = useRef<HTMLInputElement>(null);
  const vehiclePriceInputRef = useRef<HTMLInputElement>(null);
  const lastClearedFormRef = useRef<FormSnapshot | null>(null);
  const appFrameRef = useRef<HTMLDivElement>(null);

  const validation = useMemo(() => parseLoanDraft(draft), [draft]);
  const calculation = useMemo(() => {
    if (!validation.ok) return null;
    try { return calculateLoan(validation.value); }
    catch (error) { reportClientError("calculate-loan", error); return null; }
  }, [validation]);
  const termComparison = useMemo(() => (validation.ok ? compareTerms(validation.value) : []), [validation]);
  const scenarioCalculations = useMemo(() => scenarios.flatMap((scenario) => {
    const parsed = parseLoanDraft(scenario.draft);
    if (!parsed.ok) return [];
    try { return [{ scenario, calculation: calculateLoan(parsed.value) }]; } catch { return []; }
  }), [scenarios]);
  const affordability = useMemo(() => {
    if (!validation.ok) return null;
    try {
      const target = Money.fromMajor(targetPayment || "0", validation.value.currency, "Target payment");
      if (target.minor <= 0n) return null;
      return { maximumVehicle: maximumVehiclePriceForPayment(validation.value, target), requiredDownPayment: requiredDownPaymentForTarget(validation.value, target) };
    } catch { return null; }
  }, [targetPayment, validation]);
  const visibleErrors = validationVisible ? validation.errors : {};
  const workspaceProfile = FINANCING_WORKSPACE_PROFILES[workspace.audience];

  useEffect(() => {
    appFrameRef.current?.setAttribute("data-hydrated", "true");
    const frame = window.requestAnimationFrame(() => {
      const savedAudience = loadAudiencePreference();
      if (savedAudience) setWorkspace(createEmptyFinancingWorkspace(savedAudience));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  useEffect(() => { if (showSaveDialog) saveInputRef.current?.focus(); }, [showSaveDialog]);
  useEffect(() => {
    if (!snackbar) return;
    const timeout = window.setTimeout(() => setSnackbar(null), snackbar.action ? 10_000 : 4_500);
    return () => window.clearTimeout(timeout);
  }, [snackbar]);

  const notify = (message: string) => setSnackbar({ message });
  const setValue = <K extends keyof LoanDraft>(key: K, value: LoanDraft[K]) => {
    reportMeaningfulPwaInteraction(`loan-${String(key)}`);
    setValidationVisible(true);
    setDraft((current) => updateDraft(current, key, value));
  };
  const changeFee = (id: string, key: "amount" | "treatment", value: string) => {
    reportMeaningfulPwaInteraction(`fee-${id}-${key}`);
    setValidationVisible(true);
    setDraft((current) => ({ ...current, fees: current.fees.map((fee) => fee.id === id ? { ...fee, [key]: value } : fee) } as LoanDraft));
  };
  const setWorkspaceValue = <K extends keyof FinancingWorkspaceDraft>(key: K, value: FinancingWorkspaceDraft[K]) => {
    reportMeaningfulPwaInteraction(`workspace-${String(key)}`);
    setWorkspace((current) => updateFinancingWorkspace(current, key, value));
  };
  const changeAudience = (audience: FinancingWorkspaceDraft["audience"]) => {
    reportMeaningfulPwaInteraction("workspace-audience");
    setWorkspace((current) => audience === "buyer"
      ? createEmptyFinancingWorkspace("buyer")
      : updateFinancingWorkspace(current, "audience", audience));
    saveAudiencePreference(audience);
    setConsultationOpen(FINANCING_WORKSPACE_PROFILES[audience].professional);
  };
  const clearForm = () => {
    lastClearedFormRef.current = {
      draft,
      workspace,
      targetPayment,
      dealerQuote,
      settlementMonth,
      scheduleMode,
      scenarioName,
      advancedOpen,
      consultationOpen,
      validationVisible,
    };
    setDraft(createClearedLoanDraft());
    setWorkspace(createEmptyFinancingWorkspace(workspace.audience));
    setTargetPayment("");
    setDealerQuote("");
    setSettlementMonth(1);
    setScheduleMode("monthly");
    setScenarioName("My financing plan");
    setAdvancedOpen(false);
    setConsultationOpen(false);
    setValidationVisible(false);
    setAudit(null);
    setShowSaveDialog(false);
    setView("calculator");
    setSnackbar({
      message: "Form cleared. Saved scenarios were not deleted.",
      action: "undo-clear",
    });
    window.requestAnimationFrame(() => vehiclePriceInputRef.current?.focus());
  };
  const undoClearForm = () => {
    const snapshot = lastClearedFormRef.current;
    if (!snapshot) return;
    setDraft(snapshot.draft);
    setWorkspace(snapshot.workspace);
    setTargetPayment(snapshot.targetPayment);
    setDealerQuote(snapshot.dealerQuote);
    setSettlementMonth(snapshot.settlementMonth);
    setScheduleMode(snapshot.scheduleMode);
    setScenarioName(snapshot.scenarioName);
    setAdvancedOpen(snapshot.advancedOpen);
    setConsultationOpen(snapshot.consultationOpen);
    setValidationVisible(snapshot.validationVisible);
    lastClearedFormRef.current = null;
    setSnackbar({ message: "Previous form values restored." });
    window.requestAnimationFrame(() => vehiclePriceInputRef.current?.focus());
  };
  const saveCurrentScenario = () => {
    const name = safeScenarioName(scenarioName);
    const scenario: StoredScenario = { id: crypto.randomUUID(), name, draft, workspace, updatedAt: new Date().toISOString() };
    const next = [scenario, ...scenarios].slice(0, 12); setScenarios(next); saveScenarios(next); setShowSaveDialog(false); notify(`${name} saved on this device.`);
  };
  const removeScenario = (id: string) => { const next = scenarios.filter((scenario) => scenario.id !== id); setScenarios(next); saveScenarios(next); notify("Scenario deleted."); };
  const duplicateScenario = (scenario: StoredScenario) => { const copy = { ...scenario, id: crypto.randomUUID(), name: safeScenarioName(`${scenario.name} copy`), updatedAt: new Date().toISOString() }; const next = [copy, ...scenarios].slice(0, 12); setScenarios(next); saveScenarios(next); notify("Scenario duplicated."); };
  const renameScenario = (scenario: StoredScenario) => { const proposed = window.prompt("Rename scenario", scenario.name); if (proposed === null) return; const next = scenarios.map((item) => item.id === scenario.id ? { ...item, name: safeScenarioName(proposed), updatedAt: new Date().toISOString() } : item); setScenarios(next); saveScenarios(next); };
  const loadScenario = (scenario: StoredScenario) => { const loadedWorkspace = scenario.workspace ?? createEmptyFinancingWorkspace(); setDraft(scenario.draft); setWorkspace(loadedWorkspace); saveAudiencePreference(loadedWorkspace.audience); setConsultationOpen(FINANCING_WORKSPACE_PROFILES[loadedWorkspace.audience].professional); setValidationVisible(true); setView("calculator"); window.scrollTo({ top: 0, behavior: "smooth" }); notify(`${scenario.name} loaded for editing.`); };
  const settlementRow = calculation?.schedule.find((row) => row.paymentNumber === settlementMonth);
  const dealerDifference = calculation && dealerQuote ? (() => { try { return Money.fromMajor(dealerQuote, calculation.terms.currency).subtract(calculation.totalRepayment); } catch { return null; } })() : null;

  return (
    <div className="app-frame" ref={appFrameRef} data-hydrated="false">
      <a className="skip-link" href="#main-content">Skip to calculator</a>
      <header className="topbar">
        <button className="brand" type="button" onClick={() => setView("calculator")} aria-label={`${en.productName} ${en.productDescriptor} home`}><BrandLogo /><span className="brand-copy"><strong>{en.productDescriptor}</strong><small>Transparent financing estimates</small></span></button>
        <nav className="desktop-tabs" aria-label="Primary navigation"><NavButton view="calculator" active={view === "calculator"} icon={Calculator01Icon} onSelect={setView}>Calculator</NavButton><NavButton view="compare" active={view === "compare"} icon={Analytics01Icon} onSelect={setView}>Compare terms</NavButton><NavButton view="schedule" active={view === "schedule"} icon={Calendar03Icon} onSelect={setView}>Schedule</NavButton><NavButton view="scenarios" active={view === "scenarios"} icon={Layers01Icon} onSelect={setView}>Scenarios</NavButton></nav>
        <div className="top-actions"><InstallAppButton /><a className="privacy-chip" href="/privacy" title={en.privateByDesign}><AppIcon icon={ShieldKeyIcon} size={18} /> Private</a><ThemeToggle /></div>
      </header>

      <main id="main-content">
        {view === "calculator" && <>
          <section className="hero"><div><p className="eyebrow">PLAN WITH CLARITY</p><h1>{workspaceProfile.heroTitle}</h1><p>{workspaceProfile.heroDescription}</p></div><div className="trust-note"><span><AppIcon icon={CheckmarkCircle02Icon} size={18} /></span><div><strong>Private by design</strong><small>Your calculations stay on this device.</small></div></div></section>
          <section className="audience-bar" aria-labelledby="audience-title">
            <span className="audience-icon" aria-hidden="true"><AppIcon icon={workspaceProfile.professional ? Building03Icon : Car01Icon} size={22} /></span>
            <div className="audience-copy"><p className="overline">FLEXIBLE WORKSPACE</p><h2 id="audience-title">Who is this estimate for?</h2><p>{workspaceProfile.description}</p></div>
            <label className="audience-select" htmlFor="workspace-audience"><span>Workspace</span><SelectControl id="workspace-audience" value={workspace.audience} onChange={(event) => changeAudience(event.target.value as FinancingWorkspaceDraft["audience"])}>{FINANCING_AUDIENCES.map((profile) => <option value={profile.id} key={profile.id}>{profile.label}</option>)}</SelectControl></label>
          </section>
          <section className="workspace" aria-label="Loan calculator and estimate">
            <div className="input-panel">
              <div className="section-heading"><div className="section-heading-title"><span className="step">1</span><div><p className="overline">YOUR FINANCING</p><h2>Build your estimate</h2></div></div><button className="text-button clear-form-button" type="button" onClick={clearForm}><AppIcon icon={CleanIcon} size={18} /> Clear form</button></div>
              {workspaceProfile.professional && <details className="consultation-card" open={consultationOpen} onToggle={(event) => setConsultationOpen(event.currentTarget.open)}><summary><span className="consultation-summary-icon"><AppIcon icon={Car01Icon} size={20} /></span><span><b>{workspaceProfile.contextTitle}</b><small>Optional details for saved scenarios and professional exports</small></span><AppIcon icon={ArrowDown01Icon} size={18} /></summary><div className="consultation-content"><div className="field-row"><TextField id="customer-reference" label="Customer reference" value={workspace.customerReference} placeholder="Initials or customer reference" help="Avoid government, bank, or identity numbers" onChange={(value) => setWorkspaceValue("customerReference", value)} /><TextField id="estimate-reference" label="Estimate reference" value={workspace.estimateReference} placeholder="Example: EST-2026-014" onChange={(value) => setWorkspaceValue("estimateReference", value)} /></div><div className="context-field-grid"><TextField id="vehicle-year" label="Vehicle year" value={workspace.vehicleYear} inputMode="numeric" placeholder="2026" onChange={(value) => setWorkspaceValue("vehicleYear", value)} /><TextField id="vehicle-make" label="Make" value={workspace.vehicleMake} placeholder="Vehicle make" onChange={(value) => setWorkspaceValue("vehicleMake", value)} /><TextField id="vehicle-model" label="Model" value={workspace.vehicleModel} placeholder="Vehicle model" onChange={(value) => setWorkspaceValue("vehicleModel", value)} /><TextField id="vehicle-trim" label="Trim / variant" value={workspace.vehicleTrim} placeholder="Optional variant" onChange={(value) => setWorkspaceValue("vehicleTrim", value)} /></div><div className="field-row"><TextField id="stock-reference" label="Stock / listing reference" value={workspace.stockReference} placeholder="Optional inventory reference" onChange={(value) => setWorkspaceValue("stockReference", value)} /><TextField id="market" label="Market / country" value={workspace.market} placeholder="Example: United Arab Emirates" onChange={(value) => setWorkspaceValue("market", value)} /></div><div className="field-row"><TextField id="organization-name" label="Organization / dealership" value={workspace.organizationName} placeholder="Optional organization" onChange={(value) => setWorkspaceValue("organizationName", value)} /><TextField id="prepared-by" label="Prepared by" value={workspace.preparedBy} placeholder="Representative or team" onChange={(value) => setWorkspaceValue("preparedBy", value)} /></div><p className="context-privacy-note"><AppIcon icon={ShieldKeyIcon} size={17} /> Context details do not affect the calculation. They are included only when you save this scenario or export its estimate.</p></div></details>}
              <div className="field-row vehicle-row"><MoneyField id="vehicle-price" label="Vehicle price" value={draft.vehiclePrice} currency={draft.currency} error={visibleErrors.vehiclePrice} help="The agreed cash price of the vehicle" inputRef={vehiclePriceInputRef} onChange={(value) => setValue("vehiclePrice", value)} /><label className={`field ${visibleErrors.currency ? "invalid" : ""}`} htmlFor="currency"><span className="field-label">Currency</span><SelectControl id="currency" value={draft.currency} invalid={Boolean(visibleErrors.currency)} describedBy={visibleErrors.currency ? "currency-description" : "currency-help"} onChange={(event) => setValue("currency", event.target.value)}><option value="" disabled>Select currency</option>{Object.values(CURRENCIES).map((currency) => <option key={currency.code} value={currency.code}>{currency.code} — {currency.name}</option>)}</SelectControl><span id={visibleErrors.currency ? "currency-description" : "currency-help"}>{visibleErrors.currency ? <FieldError message={visibleErrors.currency} /> : <small>ISO 4217 formatting and precision</small>}</span></label></div>
              <fieldset className="control-group"><legend>Down payment type</legend><div className="segmented"><button type="button" className={draft.downPaymentType === "fixed" ? "active" : ""} aria-pressed={draft.downPaymentType === "fixed"} onClick={() => setValue("downPaymentType", "fixed")}>Fixed amount</button><button type="button" className={draft.downPaymentType === "percentage" ? "active" : ""} aria-pressed={draft.downPaymentType === "percentage"} onClick={() => setValue("downPaymentType", "percentage")}>Percentage</button></div></fieldset>
              {draft.downPaymentType === "fixed" ? <MoneyField id="down-payment" label="Down payment" value={draft.downPayment} currency={draft.currency} error={visibleErrors.downPayment} onChange={(value) => setValue("downPayment", value)} /> : <PercentField id="down-payment" label="Down payment" value={draft.downPayment} error={visibleErrors.downPayment} onChange={(value) => setValue("downPayment", value)} />}
              <fieldset className="control-group"><legend>Interest method</legend><div className="segmented"><button type="button" className={draft.interestMethod === "flat" ? "active" : ""} aria-pressed={draft.interestMethod === "flat"} onClick={() => setValue("interestMethod", "flat")}>Flat rate</button><button type="button" className={draft.interestMethod === "reducing" ? "active" : ""} aria-pressed={draft.interestMethod === "reducing"} onClick={() => setValue("interestMethod", "reducing")}>Reducing balance</button></div><p className="method-note">{draft.interestMethod === "flat" ? "Interest is calculated on the original principal for the full term. Flat rate is not APR." : "Monthly-period estimate: interest is recalculated on each month’s opening balance. Daily accrual and lender day-count rules are excluded."}</p></fieldset>
              <div className="field-row"><PercentField id="annual-rate" label="Annual interest rate" value={draft.annualRate} error={visibleErrors.annualRate} onChange={(value) => setValue("annualRate", value)} /><label className={`field ${visibleErrors.termMonths ? "invalid" : ""}`} htmlFor="term-months"><span className="field-label">Custom term</span><span className="field-control suffix"><input id="term-months" value={draft.termMonths} inputMode="numeric" onChange={(event) => setValue("termMonths", event.target.value.replace(/\D/g, "").slice(0, 3))} aria-invalid={Boolean(visibleErrors.termMonths)} /><b>months</b></span><FieldError message={visibleErrors.termMonths} /></label></div>
              <div className="term-chips" aria-label="Common loan terms">{[12, 24, 36, 48, 60].map((term) => <button type="button" className={draft.termMonths === String(term) ? "selected" : ""} aria-pressed={draft.termMonths === String(term)} onClick={() => setValue("termMonths", String(term))} key={term}>{term} mo</button>)}</div>
              <details className="advanced-card" open={advancedOpen} onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}><summary><span><b>Fees & advanced options</b><small>Processing, insurance, balloon and extra payments</small></span><AppIcon icon={ArrowDown01Icon} size={18} /></summary><div className="advanced-content"><h3>Fees and charges</h3>{draft.fees.map((fee) => <div className="fee-row" key={fee.id}><MoneyField id={`fee-${fee.id}`} label={fee.name} value={fee.amount} currency={draft.currency} error={visibleErrors[`fee.${fee.id}`]} onChange={(value) => changeFee(fee.id, "amount", value)} /><label className="field" htmlFor={`treatment-${fee.id}`}><span className="field-label">Treatment</span><SelectControl id={`treatment-${fee.id}`} value={fee.treatment} onChange={(event) => changeFee(fee.id, "treatment", event.target.value)}><option value="financed">Financed</option><option value="upfront">Paid upfront</option><option value="monthly">Monthly</option></SelectControl></label></div>)}<div className="field-row"><MoneyField id="balloon" label="Balloon / final payment" value={draft.balloonPayment} currency={draft.currency} error={visibleErrors.balloonPayment} onChange={(value) => setValue("balloonPayment", value)} /><MoneyField id="extra-payment" label="Additional monthly payment" value={draft.additionalMonthlyPayment} currency={draft.currency} error={visibleErrors.additionalMonthlyPayment} onChange={(value) => setValue("additionalMonthlyPayment", value)} /></div></div></details>
            </div>
            {calculation ? <ResultPanel calculation={calculation} workspace={workspace} onAudit={setAudit} onSave={() => setShowSaveDialog(true)} onNotify={notify} /> : <CalculationEmpty errors={visibleErrors} fresh={!validationVisible} />}
          </section>
          {calculation && <section className="decision-section"><div className="section-title"><div><p className="overline">DECISION SUPPORT</p><h2>Affordability tools</h2></div><span>Estimates, not financial advice</span></div><div className="tools-grid">
            <article className="tool-card"><span className="tool-icon"><AppIcon icon={Target03Icon} size={21} /></span><h3>Target monthly payment</h3><p>See an estimated vehicle price and down payment for your target.</p><MoneyField id="target-payment" label="My monthly target" value={targetPayment} currency={draft.currency} onChange={setTargetPayment} />{affordability && <div className="tool-output"><span>Maximum estimated vehicle</span><strong>{formatMoney(affordability.maximumVehicle)}</strong><span>Down payment needed on this vehicle</span><strong>{affordability.requiredDownPayment ? formatMoney(affordability.requiredDownPayment) : "Target not reachable"}</strong></div>}</article>
            <article className="tool-card"><span className="tool-icon"><AppIcon icon={MoneyReceiveCircleIcon} size={21} /></span><h3>Early settlement</h3><p>Estimate the remaining reducing-balance principal after a payment.</p>{calculation.schedule.length > 0 ? <><label className="slider-label" htmlFor="settlement-month"><span>After payment {Math.min(settlementMonth, calculation.schedule.length)}</span><b>{formatMoney(settlementRow?.closingBalance ?? calculation.schedule.at(-1)?.closingBalance ?? Money.zero(calculation.terms.currency))}</b></label><input id="settlement-month" className="slider" type="range" min="1" max={calculation.schedule.length} value={Math.min(settlementMonth, calculation.schedule.length)} onChange={(event) => setSettlementMonth(Number(event.target.value))} /><small>Excludes lender-specific settlement or administrative charges.</small></> : <div className="tool-placeholder">Switch to reducing balance to simulate early settlement.</div>}</article>
            <article className="tool-card"><span className="tool-icon"><AppIcon icon={Invoice03Icon} size={21} /></span><h3>Dealer quotation check</h3><p>Compare a dealer’s quoted total repayment with this estimate.</p><MoneyField id="dealer-quote" label="Dealer total repayment" value={dealerQuote} currency={draft.currency} onChange={setDealerQuote} />{dealerDifference && <div className={`quote-difference ${dealerDifference.minor > 0n ? "costlier" : "lower"}`}><span>{dealerDifference.minor > 0n ? "Dealer quote is higher by" : "Dealer quote is lower by"}</span><strong>{formatMoney(Money.fromMinor(dealerDifference.minor < 0n ? -dealerDifference.minor : dealerDifference.minor, dealerDifference.currency))}</strong></div>}</article>
          </div><div className="metric-strip"><div><span>Cash required upfront</span><strong>{formatMoney(calculation.cashRequiredUpfront)}</strong></div><div><span>Loan-to-value ratio</span><strong>{formatScaledPercentage(calculation.loanToValueScaled, 1)}</strong></div><div><span>Effective financing cost</span><strong>{formatMoney(calculation.effectiveFinancingCost)}</strong></div></div></section>}
        </>}

        {view === "compare" && <section className="content-page"><div className="page-heading"><div><p className="overline">TERM COMPARISON</p><h1>Lower payment or lower cost?</h1><p>Compare the full financing trade-off. Flat rate and APR are never treated as equivalent.</p></div><button className="outlined-button" type="button" onClick={() => setView("calculator")}>Edit financing</button></div>{calculation ? <><div className="comparison-insight"><span><AppIcon icon={InformationCircleIcon} size={17} /></span><p><strong>{en.lowerPaymentWarning}</strong> The shortest term has the least time for interest to accumulate; a longer term can improve cash flow while increasing total cost.</p></div><div className="table-card"><div className="table-scroll"><table><caption className="sr-only">Comparison of common loan terms</caption><thead><tr><th scope="col">Term</th><th scope="col">Monthly installment</th><th scope="col">Annual interest impact</th><th scope="col">Total interest</th><th scope="col">Total repayment</th><th scope="col">vs. shortest</th><th scope="col">vs. selected</th></tr></thead><tbody>{termComparison.map((row) => <tr className={row.termMonths === calculation.terms.termMonths ? "selected-row" : ""} key={row.termMonths}><th scope="row">{row.termMonths} months {row.termMonths === calculation.terms.termMonths && <span className="selected-badge">Selected</span>}</th><td className="payment-cell">{formatMoney(row.monthlyInstallment)}</td><td>{formatMoney(row.annualInterestImpact)}</td><td>{formatMoney(row.totalInterest)}</td><td>{formatMoney(row.totalRepayment)}</td><td>{row.differenceFromShortest.minor === 0n ? "—" : `+ ${formatMoney(row.differenceFromShortest)}`}</td><td>{row.differenceFromSelected.minor === 0n ? "—" : formatMoney(row.differenceFromSelected)}</td></tr>)}</tbody></table></div></div><div className="comparison-bars" aria-label="Total repayment by term">{termComparison.map((row) => { const max = termComparison.at(-1)?.totalRepayment.minor ?? 1n; const width = Number((row.totalRepayment.minor * 10_000n) / max) / 100; return <div key={row.termMonths}><span>{row.termMonths} mo</span><div><i style={{ width: `${width}%` }} /></div><strong>{formatMoney(row.totalRepayment)}</strong></div>; })}</div></> : <CalculationEmpty errors={validation.errors} />}</section>}

        {view === "schedule" && <section className="content-page"><div className="page-heading"><div><p className="overline">AMORTIZATION</p><h1>Your balance, payment by payment.</h1><p>Every row closes to zero at maturity with currency-aware rounding.</p></div><div className="segmented compact"><button type="button" className={scheduleMode === "monthly" ? "active" : ""} onClick={() => setScheduleMode("monthly")}>Monthly</button><button type="button" className={scheduleMode === "annual" ? "active" : ""} onClick={() => setScheduleMode("annual")}>Annual</button></div></div>{calculation?.terms.interestMethod === "reducing" ? <><div className="schedule-metrics"><div><span>Opening principal</span><strong>{formatMoney(calculation.principal)}</strong></div><div><span>Scheduled installment</span><strong>{formatMoney(calculation.monthlyInstallment)}</strong></div><div><span>Payments to payoff</span><strong>{calculation.schedule.length}</strong></div><div><span>Total interest</span><strong>{formatMoney(calculation.totalInterest)}</strong></div></div><div className="table-card"><div className="table-scroll"><table><caption className="sr-only">{scheduleMode === "monthly" ? "Monthly amortization schedule" : "Annual amortization summary"}</caption>{scheduleMode === "monthly" ? <><thead><tr><th scope="col">Payment #</th><th scope="col">Opening balance</th><th scope="col">Payment</th><th scope="col">Principal</th><th scope="col">Interest</th><th scope="col">Fees</th><th scope="col">Extra</th><th scope="col">Balloon</th><th scope="col">Closing balance</th></tr></thead><tbody>{calculation.schedule.map((row) => <tr key={row.paymentNumber}><th scope="row">{row.paymentNumber}</th><td>{formatMoney(row.openingBalance)}</td><td>{formatMoney(row.scheduledPayment)}</td><td>{formatMoney(row.principal)}</td><td>{formatMoney(row.interest)}</td><td>{formatMoney(row.fees)}</td><td>{formatMoney(row.extraPayment)}</td><td>{formatMoney(row.balloonPayment)}</td><td>{formatMoney(row.closingBalance)}</td></tr>)}</tbody></> : <><thead><tr><th scope="col">Year</th><th scope="col">Opening balance</th><th scope="col">Payments</th><th scope="col">Principal</th><th scope="col">Interest</th><th scope="col">Fees</th><th scope="col">Extra</th><th scope="col">Balloon</th><th scope="col">Closing balance</th></tr></thead><tbody>{calculation.annualSummary.map((row) => <tr key={row.year}><th scope="row">Year {row.year}</th><td>{formatMoney(row.openingBalance)}</td><td>{formatMoney(row.payments)}</td><td>{formatMoney(row.principal)}</td><td>{formatMoney(row.interest)}</td><td>{formatMoney(row.fees)}</td><td>{formatMoney(row.extraPayments)}</td><td>{formatMoney(row.balloonPayments)}</td><td>{formatMoney(row.closingBalance)}</td></tr>)}</tbody></>}</table></div></div></> : <div className="empty-page"><span><AppIcon icon={CalendarClockIcon} size={30} /></span><h2>Amortization applies to reducing-balance financing</h2><p>Flat-rate estimates use a fixed total-interest calculation and do not imply a reducing-balance schedule.</p><button className="filled-button" type="button" onClick={() => { setValue("interestMethod", "reducing"); setView("calculator"); }}>Use reducing balance</button></div>}</section>}

        {view === "scenarios" && <section className="content-page">
          <div className="page-heading"><div><p className="overline">SCENARIOS</p><h1>Compare your strongest options.</h1><p>Saved privately on this device. Compare cash required, monthly payment, interest, and total cost before presenting an estimate.</p></div><button className="filled-button" type="button" onClick={() => { setView("calculator"); setShowSaveDialog(true); }}><AppIcon icon={Add01Icon} size={18} /> New scenario</button></div>
          {scenarioCalculations.length > 1 && <section className="scenario-comparison" aria-labelledby="scenario-comparison-title"><div className="scenario-comparison-heading"><div><p className="overline">SIDE-BY-SIDE VIEW</p><h2 id="scenario-comparison-title">Consultation comparison</h2></div><span>All values are estimates in each scenario&apos;s financing currency</span></div><div className="table-card"><div className="table-scroll"><table><caption className="sr-only">Comparison of saved vehicle financing scenarios</caption><thead><tr><th scope="col">Metric</th>{scenarioCalculations.map(({ scenario }) => <th scope="col" key={scenario.id}>{scenario.name}</th>)}</tr></thead><tbody><tr><th scope="row">Use case</th>{scenarioCalculations.map(({ scenario }) => <td key={scenario.id}>{FINANCING_WORKSPACE_PROFILES[scenario.workspace?.audience ?? "buyer"].label}</td>)}</tr><tr><th scope="row">Vehicle</th>{scenarioCalculations.map(({ scenario }) => <td key={scenario.id}>{scenario.workspace ? formatWorkspaceVehicle(scenario.workspace) || "Not specified" : "Not specified"}</td>)}</tr><tr><th scope="row">Cash required upfront</th>{scenarioCalculations.map(({ scenario, calculation: item }) => <td key={scenario.id}>{formatMoney(item.cashRequiredUpfront)}</td>)}</tr><tr><th scope="row">Amount financed</th>{scenarioCalculations.map(({ scenario, calculation: item }) => <td key={scenario.id}>{formatMoney(item.principal)}</td>)}</tr><tr><th scope="row">Monthly payment</th>{scenarioCalculations.map(({ scenario, calculation: item }) => <td className="payment-cell" key={scenario.id}>{formatMoney(item.estimatedMonthlyOutflow)}</td>)}</tr><tr><th scope="row">Total interest</th>{scenarioCalculations.map(({ scenario, calculation: item }) => <td key={scenario.id}>{formatMoney(item.totalInterest)}</td>)}</tr><tr><th scope="row">Total repayment</th>{scenarioCalculations.map(({ scenario, calculation: item }) => <td key={scenario.id}>{formatMoney(item.totalRepayment)}</td>)}</tr><tr><th scope="row">Financing cost</th>{scenarioCalculations.map(({ scenario, calculation: item }) => <td key={scenario.id}>{formatMoney(item.effectiveFinancingCost)}</td>)}</tr></tbody></table></div></div></section>}
          {scenarioCalculations.length > 0 ? <div className="scenario-grid">{scenarioCalculations.map(({ scenario, calculation: item }) => { const savedWorkspace = scenario.workspace ?? createEmptyFinancingWorkspace(); const savedProfile = FINANCING_WORKSPACE_PROFILES[savedWorkspace.audience]; const savedVehicle = formatWorkspaceVehicle(savedWorkspace); return <article className="scenario-card" key={scenario.id}><div className="scenario-header"><div><span className="scenario-audience"><AppIcon icon={savedProfile.professional ? Building03Icon : Car01Icon} size={15} /> {savedProfile.label}</span><small>UPDATED {new Date(scenario.updatedAt).toLocaleDateString("en-AE")}</small><h2>{scenario.name}</h2>{savedVehicle && <p>{savedVehicle}</p>}</div><details className="card-menu"><summary aria-label={`Actions for ${scenario.name}`}><AppIcon icon={MoreHorizontalIcon} /></summary><div><button type="button" onClick={() => loadScenario(scenario)}>Edit</button><button type="button" onClick={() => renameScenario(scenario)}>Rename</button><button type="button" onClick={() => duplicateScenario(scenario)}>Duplicate</button><button type="button" className="danger" onClick={() => removeScenario(scenario.id)}>Delete</button></div></details></div><div className="scenario-payment"><span>Estimated monthly payment</span><strong>{formatMoney(item.estimatedMonthlyOutflow)}</strong></div><dl><div><dt>Cash upfront</dt><dd>{formatMoney(item.cashRequiredUpfront)}</dd></div><div><dt>Principal</dt><dd>{formatMoney(item.principal)}</dd></div><div><dt>Total interest</dt><dd>{formatMoney(item.totalInterest)}</dd></div><div><dt>Total repayment</dt><dd>{formatMoney(item.totalRepayment)}</dd></div><div><dt>Financing cost</dt><dd>{formatMoney(item.effectiveFinancingCost)}</dd></div></dl><button className="outlined-button full" type="button" onClick={() => loadScenario(scenario)}>Open and edit</button></article>; })}</div> : <div className="empty-page"><span><AppIcon icon={Layers02Icon} size={30} /></span><h2>No saved scenarios yet</h2><p>Save the current calculation, then vary the down payment, rate, term, or vehicle to compare alternatives.</p><button className="filled-button" type="button" onClick={() => setView("calculator")}>Build your first scenario</button></div>}
        </section>}
      </main>

      <AppFooter />
      <nav className="mobile-nav" aria-label="Primary navigation"><NavButton view="calculator" active={view === "calculator"} icon={Calculator01Icon} onSelect={setView}>Calculate</NavButton><NavButton view="compare" active={view === "compare"} icon={Analytics01Icon} onSelect={setView}>Compare</NavButton><NavButton view="schedule" active={view === "schedule"} icon={Calendar03Icon} onSelect={setView}>Schedule</NavButton><NavButton view="scenarios" active={view === "scenarios"} icon={Layers01Icon} onSelect={setView}>Scenarios</NavButton></nav>
      <AuditDialog audit={audit} onClose={() => setAudit(null)} />
      {showSaveDialog && <div className="dialog-scrim" role="presentation"><section className="save-dialog" role="dialog" aria-modal="true" aria-labelledby="save-title"><div className="dialog-header"><div><p className="overline">SAVE LOCALLY</p><h2 id="save-title">Name this scenario</h2></div><button className="icon-button" type="button" onClick={() => setShowSaveDialog(false)} aria-label="Close save dialog"><AppIcon icon={Cancel01Icon} /></button></div><label className="field" htmlFor="scenario-name"><span className="field-label">Scenario name</span><span className="field-control"><input ref={saveInputRef} id="scenario-name" value={scenarioName} maxLength={48} onChange={(event) => setScenarioName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && saveCurrentScenario()} /></span></label><p className="privacy-copy"><AppIcon icon={ShieldKeyIcon} size={17} /> The estimate and any optional consultation context are stored only in this browser. <a href="/privacy">Privacy details</a>.</p><div className="dialog-actions"><button className="text-button" type="button" onClick={() => setShowSaveDialog(false)}>Cancel</button><button className="filled-button" type="button" onClick={saveCurrentScenario}>{workspaceProfile.saveAction}</button></div></section></div>}
      {snackbar && <div className="snackbar"><span role="status" aria-live="polite" aria-atomic="true">{snackbar.message}</span>{snackbar.action === "undo-clear" && <button className="snackbar-action" type="button" onClick={undoClearForm}>Undo</button>}<button type="button" onClick={() => setSnackbar(null)} aria-label="Dismiss notification"><AppIcon icon={Cancel01Icon} size={18} /></button></div>}
    </div>
  );
}
