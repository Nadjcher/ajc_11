"use client";

import { useSearchParams } from "next/navigation";

export function ResetNotice() {
  if (useSearchParams().get("reinitialise") !== "1") return null;
  return (
    <p data-testid="notice" className="mx-auto mt-6 w-full max-w-sm rounded-2xl border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">
      Mot de passe modifié. Vous pouvez vous connecter.
    </p>
  );
}
