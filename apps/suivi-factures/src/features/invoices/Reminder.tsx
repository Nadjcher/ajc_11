"use client";

import { useId, useState } from "react";
import { ui } from "@/components/ui";
import { useHydrated } from "@/components/useHydrated";
import { TONE_LABELS, TONES, type Tone } from "./reminder";

/** Choix du ton et copie du texte. Les deux textes sont composés par le serveur : rien n'est calculé ici. */
export function Reminder({ texts }: { texts: Record<Tone, string> }) {
  const [tone, setTone] = useState<Tone>("courtois");
  const [copy, setCopy] = useState<"" | "ok" | "echec">("");
  const hydrated = useHydrated();
  // Nom propre à cet écran : une page de relance gardée en mémoire par le navigateur ne partage pas ses boutons avec celle-ci.
  const group = useId();

  async function copyText() {
    try {
      await navigator.clipboard.writeText(texts[tone]);
      setCopy("ok");
      setTimeout(() => setCopy(""), 2000);
    } catch {
      // Presse-papiers refusé par le navigateur : le texte reste sélectionnable à la main.
      setCopy("echec");
    }
  }

  return (
    <section data-ready={hydrated} data-testid="relance" className={`${ui.card} grid gap-4`}>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm text-dim">Ton du message</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {TONES.map((value) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name={group}
                value={value}
                checked={tone === value}
                disabled={!hydrated}
                onChange={() => { setTone(value); setCopy(""); }}
                className="size-4 accent-neon"
              />
              {TONE_LABELS[value]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={ui.label}>
        Texte à copier
        <textarea readOnly data-testid="texte" value={texts[tone]} rows={14} className={`${ui.field} resize-y leading-relaxed`} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!hydrated} onClick={copyText} className={ui.primary}>
          {copy === "ok" ? "Copié" : "Copier"}
        </button>
        <p role="status" className="text-sm text-dim">
          {copy === "ok" && "Le texte est dans votre presse-papiers."}
          {copy === "echec" && "Copie impossible : sélectionnez le texte et copiez-le à la main."}
        </p>
      </div>
      <p className="text-sm text-dim">Ce texte est un modèle de courrier, pas un acte juridique.</p>
    </section>
  );
}
