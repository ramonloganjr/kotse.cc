const ERROR_KEY = "kotse-car-loan:diagnostics:v1";

export function reportClientError(scope: string, error: unknown): void {
  if (typeof window === "undefined") return;
  const event = {
    scope: scope.slice(0, 60),
    message: error instanceof Error ? error.message.slice(0, 180) : "Unknown client error",
    at: new Date().toISOString(),
  };
  try {
    const existing = JSON.parse(sessionStorage.getItem(ERROR_KEY) ?? "[]") as unknown[];
    sessionStorage.setItem(ERROR_KEY, JSON.stringify([...existing.slice(-9), event]));
  } catch {
    // Diagnostics must never interrupt financial calculations.
  }
}
