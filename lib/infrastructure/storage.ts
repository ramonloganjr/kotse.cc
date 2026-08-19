import type { LoanDraft } from "../application/loan-schema";
import {
  normalizeFinancingAudience,
  parseFinancingWorkspace,
  type FinancingAudience,
  type FinancingWorkspaceDraft,
} from "../application/financing-workspace";

const STORAGE_KEY = "kotse-car-loan:scenarios:v1";
const THEME_STORAGE_KEY = "kotse-car-loan:theme";
const AUDIENCE_STORAGE_KEY = "kotse-car-loan:audience";
const MAX_SCENARIOS = 12;

function readWithNamespaceMigration(storage: Storage, currentKey: string): string | null {
  const currentValue = storage.getItem(currentKey);
  if (currentValue !== null) return currentValue;
  const namespaceStart = currentKey.indexOf("-car-loan:");
  if (namespaceStart < 0) return null;
  const keySuffix = currentKey.slice(namespaceStart);
  for (let index = 0; index < storage.length; index += 1) {
    const candidateKey = storage.key(index);
    if (!candidateKey || candidateKey === currentKey || !candidateKey.endsWith(keySuffix)) continue;
    const previousValue = storage.getItem(candidateKey);
    if (previousValue === null) continue;
    try {
      storage.setItem(currentKey, previousValue);
      storage.removeItem(candidateKey);
    } catch {
      // Preserve the previous value if storage is unavailable or full.
    }
    return previousValue;
  }
  return null;
}

export interface StoredScenario {
  readonly id: string;
  readonly name: string;
  readonly draft: LoanDraft;
  readonly workspace?: FinancingWorkspaceDraft;
  readonly updatedAt: string;
}

function isStoredScenario(value: unknown): value is StoredScenario {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<StoredScenario>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    candidate.name.length <= 48 &&
    typeof candidate.updatedAt === "string" &&
    Boolean(candidate.draft && typeof candidate.draft === "object") &&
    (candidate.workspace === undefined || parseFinancingWorkspace(candidate.workspace) !== null)
  );
}

export function loadScenarios(): readonly StoredScenario[] {
  try {
    const raw = readWithNamespaceMigration(localStorage, STORAGE_KEY);
    if (!raw || raw.length > 200_000) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(isStoredScenario).slice(0, MAX_SCENARIOS).map((scenario) => ({
          ...scenario,
          workspace: scenario.workspace
            ? parseFinancingWorkspace(scenario.workspace) ?? undefined
            : undefined,
        }))
      : [];
  } catch {
    return [];
  }
}

export function loadThemePreference(): "light" | "dark" | null {
  try {
    const value = readWithNamespaceMigration(localStorage, THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

export function saveThemePreference(theme: "light" | "dark"): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Theme selection remains functional when persistence is unavailable.
  }
}

export function loadAudiencePreference(): FinancingAudience | null {
  try {
    const value = readWithNamespaceMigration(localStorage, AUDIENCE_STORAGE_KEY);
    const audience = normalizeFinancingAudience(value);
    if (audience && audience !== value) localStorage.setItem(AUDIENCE_STORAGE_KEY, audience);
    return audience;
  } catch {
    return null;
  }
}

export function saveAudiencePreference(audience: FinancingAudience): void {
  try {
    localStorage.setItem(AUDIENCE_STORAGE_KEY, audience);
  } catch {
    // Audience selection remains functional when persistence is unavailable.
  }
}

export function saveScenarios(scenarios: readonly StoredScenario[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios.slice(0, MAX_SCENARIOS)));
  } catch {
    // Storage may be disabled or full. Calculations remain fully functional.
  }
}

export function safeScenarioName(value: string): string {
  return Array.from(value)
    .filter((character) => {
      const code = character.codePointAt(0) ?? 0;
      return code > 31 && code !== 127 && character !== "<" && character !== ">";
    })
    .join("")
    .trim()
    .slice(0, 48) || "Untitled scenario";
}
