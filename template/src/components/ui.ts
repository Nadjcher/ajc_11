/** Les briques visuelles du socle. Couleurs et reliefs : uniquement les jetons de globals.css. */
export const ui = {
  field:
    "w-full rounded-2xl border border-edge bg-void/60 px-4 py-2.5 text-base text-fg shadow-well placeholder:text-dim/85 focus:border-pulse aria-invalid:border-alert",
  label: "grid content-start gap-1.5 text-sm text-dim",
  primary:
    "rounded-full bg-gradient-to-br from-pulse to-[#7c6cf6] px-6 py-2.5 text-center font-semibold text-void shadow-neon transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg disabled:opacity-50 disabled:shadow-none",
  secondary:
    "rounded-full border border-line bg-panel px-5 py-2.5 text-center text-sm text-fg shadow-panel transition hover:bg-raised disabled:opacity-50",
  error: "text-sm text-alert",
  link: "text-pulse underline decoration-pulse/40 underline-offset-4 transition hover:text-fg hover:decoration-fg",
  /** Carte : tout bloc de contenu posé sur le fond. */
  card: "rounded-3xl border border-white/5 bg-panel p-6 shadow-panel",
  /** Petit libellé au-dessus d'un titre ou d'un chiffre. */
  eyebrow: "text-xs font-medium uppercase tracking-[0.22em] text-pulse",
};
