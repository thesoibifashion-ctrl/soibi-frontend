import { isNetworkFailure, networkStatus, reportNetworkFailure } from "@/lib/network-status";

/** Access tokens live only for the lifetime of this JavaScript application. */
let accessToken: string | null = null;
let authenticatedUser: Record<string, unknown> | null = null;
let refreshInFlight: Promise<boolean> | null = null;
let initialization: Promise<boolean> | null = null;
let transientRefreshFailure = false;
let authRestoreFailed = false;
let logoutGeneration = 0;
let logoutChannel: BroadcastChannel | null = null;

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export const isAuthSessionEndpoint = (path: string) =>
  ["/api/auth/login", "/api/auth/request-code", "/api/auth/verify-code", "/api/auth/refresh", "/api/auth/logout"]
    .some((endpoint) => path.split("?")[0] === endpoint);

export const authStorage = {
  getToken: () => accessToken,
  getUser: () => authenticatedUser,
  hasTransientRefreshFailure: () => transientRefreshFailure,
  hasAuthRestoreFailed: () => authRestoreFailed,
  setToken: (token: string, user?: Record<string, unknown>) => {
    accessToken = token;
    authRestoreFailed = false;
    if (user) authenticatedUser = user;
    if (typeof window !== "undefined") window.dispatchEvent(new Event("auth-change"));
  },
  removeToken: () => {
    accessToken = null;
    authenticatedUser = null;
    if (typeof window !== "undefined") window.dispatchEvent(new Event("auth-change"));
  },
};

export async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    const refresh = async () => {
      const generation = logoutGeneration;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        transientRefreshFailure = false;
        try {
          const requestRefresh = async () => {
            const controller = new AbortController();
            const timeout = setTimeout(() => {
              controller.abort(new DOMException("Refresh request timed out", "TimeoutError"));
            }, 10_000);

            try {
              const response = await fetch(`${API_URL}/api/auth/refresh`, {
                method: "POST",
                credentials: "include",
                signal: controller.signal,
              });
              const body = response.ok ? await response.json() : null;
              return { response, body };
            } finally {
              clearTimeout(timeout);
            }
          };
          const response = typeof navigator !== "undefined" && navigator.locks
            ? await navigator.locks.request("soibi-auth-refresh", requestRefresh)
            : await requestRefresh();
          networkStatus.reportResponse();
          if (generation !== logoutGeneration) return false;
          if (!response.response.ok) {
            const status = response.response.status;
            if (status === 401 || status === 403) {
              authStorage.removeToken();
              transientRefreshFailure = false;
            } else {
              transientRefreshFailure = status === 429 || status >= 500;
            }
          } else if (!response.body?.success || !response.body.data?.accessToken) {
            // A malformed success response is not one of the retryable transport/server failures.
            transientRefreshFailure = false;
          } else {
            transientRefreshFailure = false;
            if (generation !== logoutGeneration) return false;
            authStorage.setToken(response.body.data.accessToken, response.body.data.user);
            return true;
          }
        } catch (error) {
          reportNetworkFailure(error);
          // Retry transport failures and request timeouts, but not malformed JSON or local errors.
          transientRefreshFailure = isNetworkFailure(error) ||
            (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError"));
        }

        if (!transientRefreshFailure || attempt === 3) return false;
        await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
      }
      return false;
    };
    refreshInFlight = refresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export function initializeAuth(): Promise<boolean> {
  if (!initialization) {
    authRestoreFailed = false;
    initialization = refreshSession().then((restored) => {
      authRestoreFailed = !restored && transientRefreshFailure;
      return restored;
    }).finally(() => {
      initialization = null;
    });
  }
  return initialization;
}

export async function logout(): Promise<void> {
  logoutGeneration += 1;
  const attempt = async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      networkStatus.reportResponse();
      if (!response.ok) throw new Error(`Logout failed (${response.status})`);
    } catch (error) {
      reportNetworkFailure(error);
      throw error;
    }
  };

  try {
    await attempt();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    try {
      await attempt();
    } catch {
      throw new Error("We couldn't sign you out. Please check your connection and try again.");
    }
  }

  authStorage.removeToken();
  if (typeof window !== "undefined") window.dispatchEvent(new Event("auth-logout"));
  transientRefreshFailure = false;
  authRestoreFailed = false;
  initialization = Promise.resolve(false);
  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    logoutChannel ??= new BroadcastChannel("auth-session");
    logoutChannel.postMessage({ type: "logout" });
  } else if (typeof window !== "undefined") {
    localStorage.setItem("auth-logout", String(Date.now()));
    localStorage.removeItem("auth-logout");
  }
}

if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  logoutChannel = new BroadcastChannel("auth-session");
  logoutChannel.addEventListener("message", (event) => {
    if (event.data?.type === "logout") { authStorage.removeToken(); window.dispatchEvent(new Event("auth-logout")); }
  });
}

if (typeof window !== "undefined") window.addEventListener("storage", (event) => {
  if (event.key === "auth-logout") { authStorage.removeToken(); window.dispatchEvent(new Event("auth-logout")); }
});
