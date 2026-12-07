"use client";

import { useAuth } from "@/providers/query-provider";

export function AuthRestoreNotice() {
  const { authRestoreFailed, retryAuth } = useAuth();
  if (!authRestoreFailed) return null;

  return (
    <div role="alert" className="rounded-xl border border-black/10 bg-white p-4 text-sm text-black">
      <p>Couldn&apos;t restore your session.</p>
      <button type="button" onClick={retryAuth} className="mt-2 underline">
        Retry
      </button>
    </div>
  );
}
