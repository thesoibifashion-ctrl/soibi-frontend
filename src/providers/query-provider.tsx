"use client";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { authStorage, initializeAuth } from "@/lib/auth-storage";

export interface AuthContextValue {
  isAuthenticated: boolean;
  isInitializing: boolean;
  authRestoreFailed: boolean;
  retryAuth: () => void;
  user: Record<string, unknown> | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within QueryProvider");
  return context;
}

interface QueryProviderProps {
  children: ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60 * 1000, refetchOnWindowFocus: false } } }),
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<Record<string, unknown> | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [authRestoreFailed, setAuthRestoreFailed] = useState(false);
  const retryAuth = () => {
    setIsInitializing(true);
    setAuthRestoreFailed(false);
    void initializeAuth().then(() => {
      setIsAuthenticated(Boolean(authStorage.getToken()));
      setUser(authStorage.getUser());
      setAuthRestoreFailed(authStorage.hasAuthRestoreFailed());
      setIsInitializing(false);
    });
  };
  useEffect(() => {
    let active = true;
    const handleAuthChange = () => {
      setIsAuthenticated(Boolean(authStorage.getToken()));
      setUser(authStorage.getUser());
      if (authStorage.getToken()) {
        setAuthRestoreFailed(false);
        setIsInitializing(false);
      }
    };
    const clearAuthQueries = () => queryClient.clear();
    window.addEventListener("auth-logout", clearAuthQueries);
    window.addEventListener("auth-change", handleAuthChange);
    const initialize = () => {
      setIsInitializing(true);
      setAuthRestoreFailed(false);
      void initializeAuth().then(() => {
        if (active) {
          setIsAuthenticated(Boolean(authStorage.getToken()));
          setUser(authStorage.getUser());
          setAuthRestoreFailed(authStorage.hasAuthRestoreFailed());
          setIsInitializing(false);
        }
      });
    };
    const handleOnline = () => initialize();
    window.addEventListener("online", handleOnline);
    initialize();
    return () => {
      active = false;
      window.removeEventListener("auth-logout", clearAuthQueries);
      window.removeEventListener("auth-change", handleAuthChange);
      window.removeEventListener("online", handleOnline);
    };
  }, []);


  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ isAuthenticated, isInitializing, authRestoreFailed, retryAuth, user }}>
        {children}
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}
