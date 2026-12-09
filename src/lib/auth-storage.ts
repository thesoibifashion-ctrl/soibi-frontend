const ACCESS_TOKEN_KEY = "soibi.access-token";
const AUTH_USER_KEY = "soibi.auth-user";

let accessToken: string | null = null;
let authenticatedUser: Record<string, unknown> | null = null;
let initialized = false;
let expiryTimer: number | null = null;
let logoutChannel: BroadcastChannel | null = null;

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function browserStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function tokenExpiry(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    const payload = JSON.parse(window.atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: unknown };
    return typeof payload.exp === "number" && Number.isFinite(payload.exp) ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function isUsableToken(token: string): boolean {
  const expiresAt = tokenExpiry(token);
  return expiresAt !== null && expiresAt > Date.now();
}

function emitAuthChange(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("auth-change"));
}

function clearExpiryTimer(): void {
  if (expiryTimer !== null && typeof window !== "undefined") window.clearTimeout(expiryTimer);
  expiryTimer = null;
}

function removeStoredSession(): void {
  const storage = browserStorage();
  try {
    storage?.removeItem(ACCESS_TOKEN_KEY);
    storage?.removeItem(AUTH_USER_KEY);
  } catch {
    // Storage may be disabled; the in-memory session is still cleared.
  }
}

function expireSession(): void {
  accessToken = null;
  authenticatedUser = null;
  initialized = true;
  clearExpiryTimer();
  removeStoredSession();
  emitAuthChange();
}

function scheduleExpiration(token: string): void {
  clearExpiryTimer();
  if (typeof window === "undefined") return;
  const expiresAt = tokenExpiry(token);
  if (expiresAt === null) {
    expireSession();
    return;
  }
  expiryTimer = window.setTimeout(() => {
    if (accessToken === token && !isUsableToken(token)) expireSession();
  }, Math.max(0, expiresAt - Date.now()));
}

function loadStoredSession(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  accessToken = null;
  authenticatedUser = null;

  const storage = browserStorage();
  if (!storage) return;

  try {
    const storedToken = storage.getItem(ACCESS_TOKEN_KEY);
    if (!storedToken) {
      return;
    }
    if (!isUsableToken(storedToken)) {
      removeStoredSession();
      return;
    }

    const userText = storage.getItem(AUTH_USER_KEY);
    let user: Record<string, unknown> | null = null;
    if (userText) {
      const parsed: unknown = JSON.parse(userText);
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        removeStoredSession();
        return;
      }
      user = parsed as Record<string, unknown>;
    }

    accessToken = storedToken;
    authenticatedUser = user;
    scheduleExpiration(storedToken);
  } catch {
    removeStoredSession();
    accessToken = null;
    authenticatedUser = null;
  }
}

export const isAuthSessionEndpoint = (path: string): boolean =>
  ["/api/auth/login", "/api/auth/request-code", "/api/auth/verify-code", "/api/auth/logout", "/api/auth/google", "/api/auth/google/callback"]
    .includes(path.split("?")[0] ?? path);

export const authStorage = {
  getToken: (): string | null => {
    loadStoredSession();
    if (accessToken && !isUsableToken(accessToken)) expireSession();
    return accessToken;
  },
  getUser: (): Record<string, unknown> | null => {
    loadStoredSession();
    if (accessToken && !isUsableToken(accessToken)) expireSession();
    return authenticatedUser;
  },
  setToken: (token: string, user?: Record<string, unknown>): boolean => {
    if (typeof window === "undefined" || typeof token !== "string" || !isUsableToken(token)) {
      expireSession();
      return false;
    }

    loadStoredSession();
    accessToken = token;
    authenticatedUser = user ?? null;
    initialized = true;
    const storage = browserStorage();
    try {
      storage?.setItem(ACCESS_TOKEN_KEY, token);
      if (user) storage?.setItem(AUTH_USER_KEY, JSON.stringify(user));
      else storage?.removeItem(AUTH_USER_KEY);
    } catch {
      // Keep this tab authenticated even if persistent storage is unavailable.
    }
    scheduleExpiration(token);
    emitAuthChange();
    return true;
  },
  removeToken: (): void => expireSession(),
  clearIfTokenMatches: (token: string | null): void => {
    if (token && authStorage.getToken() === token) expireSession();
  },
};

export async function initializeAuth(): Promise<boolean> {
  loadStoredSession();
  return Boolean(authStorage.getToken());
}

export async function logout(): Promise<void> {
  // Logout is local and immediate; the API endpoint has no server-side session to revoke.
  authStorage.removeToken();
  if (typeof window !== "undefined") window.dispatchEvent(new Event("auth-logout"));
  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    logoutChannel ??= new BroadcastChannel("auth-session");
    logoutChannel.postMessage({ type: "logout" });
  }

  if (API_URL) {
    void fetch(`${API_URL}/api/auth/logout`, { method: "POST" }).catch(() => undefined);
  }
}

if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  logoutChannel = new BroadcastChannel("auth-session");
  logoutChannel.addEventListener("message", (event) => {
    if (event.data?.type === "logout") {
      expireSession();
      window.dispatchEvent(new Event("auth-logout"));
    }
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === ACCESS_TOKEN_KEY || event.key === AUTH_USER_KEY || event.key === null) {
      initialized = false;
      loadStoredSession();
      emitAuthChange();
    }
  });
}
