"use client";

import { useId, useState } from "react";
import { ui } from "@/components/ui";
import { useHydrated } from "@/components/useHydrated";
import { TONE_LABELS, TONES, type ReminderMessage, type Tone } from "./reminder";

type Part = keyof ReminderMessage;
const COPY_LABELS: Record<Part, string> = { subject: "Copier l'objet", body: "Copier le message" };
const COPIED: Record<Part, string> = { subject: "L'objet est dans votre presse-papiers.", body: "Le message est dans votre presse-papiers." };

/** Choix du ton et copie de l'objet et du message. Les textes sont composés par le serveur : rien n'est calculé ici. */
export function Reminder({ messages, shortDelay }: { messages: Record<Tone, ReminderMessage>; shortDelay: boolean }) {
  const [tone, setTone] = useState<Tone>("courtois");
  const [copy, setCopy] = useState<{ part: Part; ok: boolean } | null>(null);
  const hydrated = useHydrated();
  // Nom propre à cet écran : une page de relance gardée en mémoire par le navigateur ne partage pas ses boutons avec celle-ci.
  const group = useId();
  const message = messages[tone];

  async function copyPart(part: Part) {
    try {
      await navigator.clipboard.writeText(message[part]);
      setCopy({ part, ok: true });
      setTimeout(() => setCopy((current) => (current?.part === part ? null : current)), 2000);
    } catch {
      // Presse-papiers refusé par le navigateur : le texte reste sélectionnable à la main.
      setCopy({ part, ok: false });
    }
  }

  const button = (part: Part) => (
    <button type="button" disabled={!hydrated} onClick={() => copyPart(part)} className={part === "body" ? ui.primary : ui.secondary}>
      {copy?.part === part && copy.ok ? "Copié" : COPY_LABELS[part]}
    </button>
  );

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
                onChange={() => { setTone(value); setCopy(null); }}
                className="size-4 accent-neon"
              />
              {TONE_LABELS[value]}
            </label>
          ))}
        </div>
        {shortDelay && <p data-testid="conseil-ton" className="text-sm text-dim">Moins de 8 jours de retard : le rappel courtois suffit en général.</p>}
      </fieldset>
      <div className="grid gap-2">
        <label className={ui.label}>
          Objet
          <input readOnly data-testid="objet" value={message.subject} className={ui.field} />
        </label>
        <div>{button("subject")}</div>
      </div>
      <div className="grid gap-2">
        <label className={ui.label}>
          Message
          <textarea readOnly data-testid="texte" value={message.body} rows={13} className={`${ui.field} resize-y leading-relaxed`} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          {button("body")}
          <p role="status" className="text-sm text-dim">
            {copy?.ok && COPIED[copy.part]}
            {copy && !copy.ok && "Copie impossible : sélectionnez le texte et copiez-le à la main."}
          </p>
        </div>
      </div>
      <p data-testid="piece-jointe" className="text-sm text-dim">Pensez à joindre la facture.</p>
      <p className="text-sm text-dim">Ce texte est un modèle de courrier. Ce n&apos;est pas une mise en demeure formelle et il ne remplace pas un conseil juridique.</p>
    </section>
  );
}
