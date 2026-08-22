export type FinancingAudience = "buyer" | "dealership";

export interface FinancingWorkspaceProfile {
  readonly id: FinancingAudience;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly contextTitle: string;
  readonly saveAction: string;
  readonly reportTitle: string;
  readonly heroTitle: string;
  readonly heroDescription: string;
  readonly professional: boolean;
}

export interface FinancingWorkspaceDraft {
  readonly audience: FinancingAudience;
  readonly customerReference: string;
  readonly estimateReference: string;
  readonly vehicleYear: string;
  readonly vehicleMake: string;
  readonly vehicleModel: string;
  readonly vehicleTrim: string;
  readonly stockReference: string;
  readonly organizationName: string;
  readonly preparedBy: string;
  readonly market: string;
}

export const FINANCING_WORKSPACE_PROFILES: Readonly<Record<FinancingAudience, FinancingWorkspaceProfile>> = {
  buyer: {
    id: "buyer",
    label: "Car buyer",
    shortLabel: "Buyer",
    description: "A simple personal estimate for affordability and financing comparison.",
    contextTitle: "Personal financing plan",
    saveAction: "Save scenario",
    reportTitle: "Vehicle financing estimate",
    heroTitle: "Know the real cost before you commit.",
    heroDescription: "Precise car financing estimates with every formula open for inspection.",
    professional: false,
  },
  dealership: {
    id: "dealership",
    label: "Dealership",
    shortLabel: "Dealer",
    description: "For sales agents, dealership teams, and automotive professionals preparing customer estimates.",
    contextTitle: "Dealership consultation details",
    saveAction: "Save consultation scenario",
    reportTitle: "Dealership financing estimate",
    heroTitle: "Turn vehicle details into clear financing scenarios.",
    heroDescription: "Prepare, compare, and present auditable customer estimates without implying lender approval.",
    professional: true,
  },
};

export const FINANCING_AUDIENCES = Object.values(FINANCING_WORKSPACE_PROFILES);

const FIELD_LIMITS = {
  customerReference: 64,
  estimateReference: 48,
  vehicleYear: 4,
  vehicleMake: 48,
  vehicleModel: 64,
  vehicleTrim: 64,
  stockReference: 48,
  organizationName: 80,
  preparedBy: 64,
  market: 48,
} as const satisfies Readonly<Record<Exclude<keyof FinancingWorkspaceDraft, "audience">, number>>;

export function isFinancingAudience(value: unknown): value is FinancingAudience {
  return typeof value === "string" && value in FINANCING_WORKSPACE_PROFILES;
}

export function normalizeFinancingAudience(value: unknown): FinancingAudience | null {
  if (isFinancingAudience(value)) return value;
  return value === "sales-agent" || value === "automotive-company" ? "dealership" : null;
}

/**
 * Keystroke-safe cleaning for a context field.
 *
 * Removes control and markup characters and enforces the length bound, but deliberately
 * preserves interior and trailing spaces: these fields are controlled inputs, so collapsing
 * or trimming here would delete the space the moment the user types it and make multi-word
 * values ("Land Rover") impossible to enter. Whitespace is tidied on commit instead, by
 * {@link normalizeWorkspaceText}.
 */
export function sanitizeWorkspaceInput(value: string, maximumLength: number): string {
  return Array.from(value)
    .map((character) => character === "\n" || character === "\r" || character === "\t" ? " " : character)
    .filter((character) => {
      const code = character.codePointAt(0) ?? 0;
      return code >= 32 && code !== 127 && character !== "<" && character !== ">";
    })
    .join("")
    .slice(0, maximumLength);
}

/** Commit-time cleaning: everything {@link sanitizeWorkspaceInput} does, plus whitespace tidying. */
export function sanitizeWorkspaceText(value: string, maximumLength: number): string {
  return normalizeWorkspaceText(sanitizeWorkspaceInput(value, maximumLength));
}

function normalizeWorkspaceText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function createEmptyFinancingWorkspace(
  audience: FinancingAudience = "buyer",
): FinancingWorkspaceDraft {
  return {
    audience,
    customerReference: "",
    estimateReference: "",
    vehicleYear: "",
    vehicleMake: "",
    vehicleModel: "",
    vehicleTrim: "",
    stockReference: "",
    organizationName: "",
    preparedBy: "",
    market: "",
  };
}

export function updateFinancingWorkspace<K extends keyof FinancingWorkspaceDraft>(
  workspace: FinancingWorkspaceDraft,
  key: K,
  value: FinancingWorkspaceDraft[K],
): FinancingWorkspaceDraft {
  if (key === "audience") {
    return isFinancingAudience(value) ? { ...workspace, audience: value } : workspace;
  }
  const fieldKey = key as keyof typeof FIELD_LIMITS;
  const textValue = String(value);
  const limit = FIELD_LIMITS[fieldKey];
  const sanitized = fieldKey === "vehicleYear"
    ? textValue.replace(/\D/g, "").slice(0, limit)
    : sanitizeWorkspaceInput(textValue, limit);
  return { ...workspace, [key]: sanitized };
}

/** Tidies whitespace across every context field. Use before saving, comparing, or exporting. */
export function normalizeFinancingWorkspace(
  workspace: FinancingWorkspaceDraft,
): FinancingWorkspaceDraft {
  const fields = Object.fromEntries(
    (Object.keys(FIELD_LIMITS) as readonly (keyof typeof FIELD_LIMITS)[]).map((key) => [
      key,
      normalizeWorkspaceText(workspace[key]).slice(0, FIELD_LIMITS[key]),
    ]),
  ) as Omit<FinancingWorkspaceDraft, "audience">;
  return { ...workspace, ...fields };
}

export function parseFinancingWorkspace(value: unknown): FinancingWorkspaceDraft | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<Record<keyof FinancingWorkspaceDraft, unknown>>;
  const audience = normalizeFinancingAudience(candidate.audience);
  if (!audience) return null;
  let workspace = createEmptyFinancingWorkspace(audience);
  for (const key of Object.keys(FIELD_LIMITS) as readonly (keyof typeof FIELD_LIMITS)[]) {
    const field = candidate[key];
    if (typeof field !== "string" || field.length > FIELD_LIMITS[key] * 2) return null;
    workspace = updateFinancingWorkspace(workspace, key, field);
  }
  return normalizeFinancingWorkspace(workspace);
}

export function formatWorkspaceVehicle(workspace: FinancingWorkspaceDraft): string {
  return [workspace.vehicleYear, workspace.vehicleMake, workspace.vehicleModel, workspace.vehicleTrim]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}

export function hasWorkspaceContext(workspace: FinancingWorkspaceDraft): boolean {
  return (Object.keys(FIELD_LIMITS) as readonly (keyof typeof FIELD_LIMITS)[])
    .some((key) => workspace[key].trim().length > 0);
}
