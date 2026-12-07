"use client";

import { useSearchParams } from "next/navigation";

export function ResetNotice() {
  if (useSearchParams().get("reinitialise") !== "1") return null;
  return (
    <p data-testid="notice" className="mx-auto mt-6 w-full max-w-sm rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
      Mot de passe modifié. Vous pouvez vous connecter.
    </p>
  );
}
