import { signal } from "vela";

export type UserRole = "Admin" | "Viewer";

export interface MockSession {
  readonly email: string;
  readonly name: string;
  readonly role: UserRole;
}

const STORAGE_KEY = "vela_dashboard_mock_session";

function loadInitialSession(): MockSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "email" in parsed &&
      "name" in parsed &&
      "role" in parsed &&
      typeof parsed.email === "string" &&
      typeof parsed.name === "string" &&
      (parsed.role === "Admin" || parsed.role === "Viewer")
    ) {
      return { email: parsed.email, name: parsed.name, role: parsed.role };
    }
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  return null;
}

export const sessionSignal = signal<MockSession | null>(null);
export const authReadySignal = signal(false);

export function hydrateSessionFromStorage(): void {
  const saved = loadInitialSession();
  if (saved) {
    sessionSignal.set(saved);
  }
  authReadySignal.set(true);
}

export function signInMock(email: string, role: UserRole): MockSession {
  const localPart = email.split("@")[0] ?? "user";
  const displayName = localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  const next: MockSession = {
    email,
    name: displayName || "Vela User",
    role,
  };
  sessionSignal.set(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }
  return next;
}

export function signOutMock(): void {
  sessionSignal.set(null);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}
