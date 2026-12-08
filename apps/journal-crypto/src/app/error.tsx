"use client";

import { ui } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">Une erreur est survenue</h1>
      <p className="text-stone-700">Vous pouvez réessayer. Si le problème persiste, revenez dans quelques minutes.</p>
      <button type="button" onClick={reset} className={`${ui.primary} self-start`}>Réessayer</button>
    </main>
  );
}
