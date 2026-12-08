// Identité de l'éditeur et version des conditions : le seul fichier à remplir pour les pages légales.
// Tant qu'un champ vaut « [À COMPLÉTER] », les pages légales affichent un bandeau « brouillon »
// et l'app refuse de démarrer en production (voir src/instrumentation-node.ts).

export const TODO = "[À COMPLÉTER]";

/** Nom du produit, tel qu'il apparaît dans les textes légaux et les e-mails. */
export const APP_NAME: string = "Journal Crypto";

/**
 * Version des conditions générales. À changer à chaque modification du texte de /cgu :
 * elle est enregistrée avec la date d'acceptation de chaque compte, pour savoir quel texte a été accepté.
 */
export const TERMS_VERSION = "2026-12.2";

export const legal = {
  /** Ce que fait le service, en une phrase (article « Objet » des conditions). */
  service:
    "Le service permet de tenir un journal de ses trades de cryptomonnaies déjà clôturés et d'en consulter le bilan. Il ne passe aucun ordre, ne se connecte à aucune plateforme d'échange et ne fournit aucun conseil en investissement.",
  /** Raison sociale ou nom, forme juridique et capital. */
  editor: TODO,
  address: TODO,
  /** SIREN ou SIRET. */
  registration: TODO,
  /** Numéro de TVA, ou « TVA non applicable, art. 293 B du CGI ». */
  vat: TODO,
  publicationDirector: TODO,
  contactEmail: TODO,
  /** Hébergeur de l'application : nom, adresse, téléphone. */
  host: TODO,
  /** Hébergeur de la base de données, s'il est différent. */
  databaseHost: TODO,
  /** Prix de l'abonnement, tel qu'affiché au client (par exemple « 5 € TTC par mois »). */
  price: "5 € par mois",
  /** Médiateur de la consommation désigné. */
  mediator: TODO,
  /** Durée de conservation des données après la suppression du compte (sauvegardes comprises). */
  retention: TODO,
  /** Droit de rétractation : délai de quatorze jours, cas d'un service numérique fourni immédiatement, remboursement. */
  withdrawal: `${TODO} par un juriste : droit de rétractation.`,
  /** Engagement de disponibilité et limites de responsabilité admissibles envers un consommateur. */
  liability: `${TODO} par un juriste : disponibilité du service et responsabilité.`,
  /** Droit applicable et juridiction compétente. */
  governingLaw: `${TODO} par un juriste : droit applicable et juridiction.`,
  /** Pays de traitement des données et garanties de transfert hors de l'Union européenne. */
  dataTransfers: `${TODO} par un juriste : pays de traitement et garanties de transfert hors de l'Union européenne.`,
};

/** Nom du socle : une app qui le porte encore n'a pas été renommée. */
const PLACEHOLDER_NAME = "Mon SaaS";

export type LegalField = keyof typeof legal;

/** Champs encore à remplir. Vide quand les pages légales sont publiables (sous réserve de relecture par un juriste). */
export function legalMissing(values: Record<string, string> = { ...legal, appName: APP_NAME === PLACEHOLDER_NAME ? TODO : APP_NAME }): string[] {
  return Object.entries(values).filter(([, value]) => value.includes(TODO) || value.trim() === "").map(([key]) => key);
}
