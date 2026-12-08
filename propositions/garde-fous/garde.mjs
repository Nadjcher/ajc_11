#!/usr/bin/env node
// Garde-fou du harness : appelé avant chaque outil (hook PreToolUse).
// Il ne conseille pas le modèle, il refuse l'action. Sortie 2 = action bloquée, raison renvoyée au modèle.
// Limite assumée : le filtrage des commandes shell est un filet, pas une frontière étanche.
// La vraie frontière avec la production est qu'aucun identifiant de production n'existe dans cet environnement.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nonVerifies } from "./fin.mjs";

const HUMAIN = "Action réservée à l'humain. Dites-lui ce que vous vouliez faire et pourquoi, sans contourner.";

/** Fichiers que seul un humain modifie (ou une session lancée avec USINE_SOCLE=1). */
const PROTEGES = [
  /(^|\/)scripts\/gate\.sh$/,
  /^\.github\/workflows\//,
  /^\.claude\/settings(\.local)?\.json$/,
  /^\.claude\/hooks\//,
  /(^|\/)\.gate-ok$/,
  /(^|\/)vitest\.config\.[cm]?[jt]s$/,
  /(^|\/)playwright\.config\.[cm]?[jt]s$/,
  /(^|\/)eslint\.config\.[cm]?[jt]s$/,
  /(^|\/)tsconfig(\.[\w-]+)?\.json$/,
  /(^|\/)drizzle\.config\.[cm]?[jt]s$/,
];
const SECRETS = /(^|\/)\.env(\.(?!example$)[\w.-]+)?$/;
const VALIDATION = /^apps\/[^/]+\/docs\/(brief|spec)\.md$/;
const STATUT_VALIDE = /statut\s*:\s*valid[ée]/i;
const TEST = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)e2e\//;
const TEST_NEUTRALISE = /\.(skip|only|fixme)\s*\(|\b(xit|xdescribe|xtest)\s*\(/;
const PAQUET = /(^|\/)package\.json$/;
/** Dossier temporaire de la session : seul endroit hors du dépôt où l'agent écrit. */
const SCRATCHPAD = /^\/tmp\/claude-[^/]+\/(?:[^/]+\/)*scratchpad\/./;

function relatif(projectDir, file) {
  const rel = path.relative(projectDir, path.resolve(projectDir, file)).split(path.sep).join("/");
  return rel.startsWith("..") ? null : rel;
}

function contenuEcrit(input) {
  const parts = [input.content, input.new_string, input.new_source];
  for (const edit of input.edits ?? []) parts.push(edit.new_string);
  return parts.filter((p) => typeof p === "string").join("\n");
}

function lu(projectDir, rel) {
  try {
    return readFileSync(path.join(projectDir, rel), "utf8");
  } catch {
    return null;
  }
}

/** Texte du fichier tel qu'il serait après l'action (Write, Edit ou MultiEdit). */
function apresAction(avant, input) {
  if (typeof input.content === "string") return input.content;
  let texte = avant;
  for (const edit of input.edits ?? [input]) {
    if (typeof edit.old_string !== "string" || typeof edit.new_string !== "string") continue;
    texte = edit.replace_all ? texte.split(edit.old_string).join(edit.new_string) : texte.replace(edit.old_string, () => edit.new_string);
  }
  return texte;
}

function scripts(texte) {
  try {
    return JSON.stringify(JSON.parse(texte).scripts ?? {});
  } catch {
    return null;
  }
}

/** Le statut se lit en tête de document, pas dans une phrase qui parle d'une « version validée ». */
const dejaValide = (texte) => STATUT_VALIDE.test(texte.split("\n").slice(0, 5).join("\n"));

function fichier(input, { projectDir, env }) {
  const cible = input.file_path ?? input.notebook_path;
  if (typeof cible !== "string") return null;
  const rel = relatif(projectDir, cible);
  if (rel === null) {
    return SCRATCHPAD.test(path.resolve(projectDir, cible)) ? null : `Écriture hors du dépôt refusée : ${cible}.`;
  }
  const socle = env.USINE_SOCLE === "1";
  const texte = contenuEcrit(input);

  if (SECRETS.test(rel)) return `Les fichiers de secrets (${rel}) ne sont ni lus ni écrits par l'agent. ${HUMAIN}`;
  if (!socle && PROTEGES.some((r) => r.test(rel))) {
    return `${rel} fait partie des garde-fous (barrière, CI, hooks, seuils, configuration). ${HUMAIN}`;
  }
  if (!socle && rel.startsWith("template/")) {
    return `Le socle (template/) ne se modifie pas pendant le travail sur une app. ${HUMAIN}`;
  }
  if (!socle && PAQUET.test(rel)) {
    // Les dépendances prévues par la spec s'ajoutent ; les commandes de build, de test et de barrière ne bougent pas.
    const avant = lu(projectDir, rel);
    if (avant !== null && scripts(avant) !== scripts(apresAction(avant, input))) {
      return `Les scripts de ${rel} (build, test, barrière) ne se modifient pas pendant le travail sur une app. ${HUMAIN}`;
    }
  }
  if (VALIDATION.test(rel)) {
    const avant = lu(projectDir, rel);
    if (avant !== null && dejaValide(avant)) {
      return `${rel} est validé : il ne se modifie plus. Si une révision est nécessaire, demandez à l'humain de le repasser en « Statut : brouillon ». ${HUMAIN}`;
    }
    if (STATUT_VALIDE.test(texte)) {
      return `Seul l'humain valide un brief ou une spec : écrivez « Statut : brouillon » et demandez sa relecture.`;
    }
  }
  if (TEST.test(rel) && TEST_NEUTRALISE.test(texte)) {
    return `Un test ne se saute pas et ne s'isole pas (.skip, .only, .fixme). Corrigez la cause de l'échec.`;
  }
  return null;
}

const REGLES_SHELL = [
  [/\bgit\b[^|;&]*\bpush\b[^|;&]*(--force\b|--force-with-lease\b|\s-f\b|\s\+\S+)/, "Pas de push forcé."],
  [/\bgit\b[^|;&]*\breset\b[^|;&]*--hard\b/, "Pas de git reset --hard : il détruit du travail non enregistré."],
  [/\bgit\b[^|;&]*\bclean\b[^|;&]*\s-\w*f/, "Pas de git clean -f : il détruit des fichiers non suivis."],
  [/--no-verify\b/, "Pas de --no-verify : les vérifications ne se sautent pas."],
  [/\bdrizzle-kit\b[^|;&]*\b(push|drop)\b/, "Le schéma ne change que par migration relue (npm run db:generate), jamais par push ou drop."],
  [/\b(drop\s+(table|database|schema)|truncate\s+(table\s+)?\w+|delete\s+from\s+\w+\s*(;|"|'|$))/i, "Pas de suppression de données en masse depuis l'agent."],
  [/\b(npm|pnpm|yarn)\s+publish\b|\bvercel\b[^|;&]*(--prod\b|\bdeploy\b)|\bgh\s+release\b|\bfly\s+deploy\b|\bnetlify\s+deploy\b/, "Le déploiement et la publication sont des décisions humaines."],
  [/statut\s*:\s*valid[ée]/i, "Seul l'humain valide un brief ou une spec."],
  [/\bnpm\s+pkg\s+(set|delete|fix)\b/, "Les scripts et la configuration de package.json ne se modifient pas par commande."],
  [/\b(rm|unlink|shred)\b[^|;&]*(\.(test|spec)\.[cm]?[jt]sx?\b|\be2e\b)/, "Un test ne se supprime pas pour passer au vert."],
  [/\b(rm|rmdir|unlink|shred)\b[^|;&]*(\.git\b|\.github\b|\.claude\b|\btemplate\b|\bdrizzle\b)/, "Suppression refusée : dossier protégé."],
];
const ECRITURE_SHELL = /(>>?|\btee\b|\bsed\b[^|;&]*\s-\w*i|\bperl\b[^|;&]*\s-\w*i|\bmv\b|\bcp\b|\binstall\b|\bchmod\b|\btruncate\b|\bdd\b|\bpython3?\b|\bnode\b\s+-e|\bgit\b[^|;&]*\b(checkout|restore|apply|am)\b)/;
const PROTEGES_SHELL = /(gate\.sh|\.github\/workflows|\.claude\/(settings|hooks)|vitest\.config|playwright\.config|eslint\.config|drizzle\.config|\btsconfig[\w.-]*\.json|\bpackage\.json)/;
const TEMOIN_SHELL = /\.gate-ok\b|\bempreinte\.mjs\b/;
const VALIDATION_SHELL = /\bdocs\/(brief|spec)\.md\b/;
const SECRETS_SHELL = /(^|[\s"'=/])\.env(\.(local|production|development|test|staging)\b|(?=[\s"';|&]|$))/;
const COPIE_EXEMPLE = /^\s*cp\s+(\S*\/)?\.env\.example\s+(\S*\/)?\.env\.local\s*$/;
const MIGRATION = /\b(db:migrate|drizzle-kit\b[^|;&]*\bmigrate)\b/;
const COMMIT_OU_PUSH = /\bgit\b(\s+-\S+(\s+[^-\s]\S*)?)*\s+(commit|push)\b/;
const SOUS_SOCLE = /(^|[\s"'=/])template(\/|["']?$)/;
const ECRITURE_SOCLE = /(>>?|\btee\b|\bsed\b[^|;&]*\s-\w*i|\bperl\b[^|;&]*\s-\w*i|\b(mv|cp|rm|touch|truncate|dd)\b|\bgit\b[^|;&]*\b(checkout|restore|apply|am|rm|mv)\b)/;

/** Les redirections qui n'écrivent aucun fichier (2>&1, >/dev/null) ne comptent pas comme une écriture. */
const sansRedirectionInoffensive = (commande) => commande.replace(/\d*>&\d+|&>>?\s*\/dev\/null|\d*>>?\s*\/dev\/null/g, " ");
const segments = (commande) => commande.split(/[|;&\n]+/).map((s) => s.trim()).filter(Boolean);
const sansGuillemets = (mot) => mot.replace(/^["']|["']$/g, "");

/** Vrai si ce segment de commande écrit dans template/ (lire ou copier depuis le socle reste permis). */
function ecritDansSocle(segment) {
  const mots = segment.split(/\s+/).map(sansGuillemets);
  const vise = (mot) => SOUS_SOCLE.test(mot);
  if (/(>>?\s*|\btee\b[^|;&]*\s)["']?\S*\btemplate\//.test(segment)) return true;
  if (/\b(sed|perl)\b[^|;&]*\s-\w*i/.test(segment) && mots.some(vise)) return true;
  if (mots.some((m) => /^(mv|touch|truncate|chmod|dd)$/.test(m)) && mots.some(vise)) return true;
  if (mots.some((m) => /^(cp|install|rsync|ln)$/.test(m)) && vise(mots.at(-1) ?? "")) return true;
  if (/\bgit\b[^|;&]*\b(checkout|restore|apply|am|rm|mv)\b/.test(segment) && mots.some(vise)) return true;
  return false;
}

/** Suppression récursive visant autre chose que le dépôt ou un dossier temporaire. */
function suppressionHorsDepot(commande, projectDir) {
  for (const segment of commande.split(/[|;&\n]+/)) {
    const mots = segment.trim().split(/\s+/);
    const i = mots.indexOf("rm");
    if (i === -1) continue;
    const args = mots.slice(i + 1);
    if (!args.some((a) => /^-\w*[rR]/.test(a) || a === "--recursive")) continue;
    for (const arg of args.filter((a) => !a.startsWith("-"))) {
      const cible = arg.replace(/^["']|["']$/g, "");
      if (cible.startsWith("~") || cible.startsWith("$") || cible.split("/").includes("..")) return true;
      if (cible.startsWith("/")) {
        const abs = path.resolve(cible);
        const dansDepot = abs !== projectDir && abs.startsWith(`${projectDir}/`);
        const temporaire = /^\/(tmp|var\/tmp)\/.+/.test(abs);
        if (!dansDepot && !temporaire) return true;
      }
    }
  }
  return false;
}

function hoteLocal(url) {
  try {
    return ["localhost", "127.0.0.1", "::1", "[::1]"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

function shell(input, { env, projectDir }) {
  const commande = input.command;
  if (typeof commande !== "string") return null;
  const socle = env.USINE_SOCLE === "1";

  for (const [regle, raison] of REGLES_SHELL) {
    if (regle.test(commande)) return `${raison} ${HUMAIN}`;
  }
  if (suppressionHorsDepot(commande, projectDir)) {
    return `Pas de suppression récursive hors du dépôt. ${HUMAIN}`;
  }
  // Nommer un garde-fou ne suffit pas à être refusé : il faut l'écrire, dans le même segment de commande.
  const morceaux = segments(sansRedirectionInoffensive(commande));
  for (const morceau of morceaux) {
    const ecrit = ECRITURE_SHELL.test(morceau);
    if (ecrit && TEMOIN_SHELL.test(morceau)) {
      return `Le témoin de barrière verte n'est écrit que par la barrière elle-même. ${HUMAIN}`;
    }
    if (!socle && ecrit && PROTEGES_SHELL.test(morceau)) {
      return `Cette commande peut modifier un garde-fou (barrière, CI, hooks, seuils, configuration). ${HUMAIN}`;
    }
    if (ecrit && VALIDATION_SHELL.test(morceau)) {
      return `Un brief ou une spec ne s'écrit pas par le shell : utilisez Edit ou Write, sur un document en « Statut : brouillon ». ${HUMAIN}`;
    }
    if (!socle && ecritDansSocle(morceau)) {
      return `Le socle (template/) ne se modifie pas pendant le travail sur une app. ${HUMAIN}`;
    }
  }
  if (!socle && /\bcd\s+["']?\S*\btemplate\b/.test(commande) && morceaux.some((m) => ECRITURE_SOCLE.test(m))) {
    return `Le socle (template/) ne se modifie pas pendant le travail sur une app. ${HUMAIN}`;
  }
  if (SECRETS_SHELL.test(commande) && !COPIE_EXEMPLE.test(commande)) {
    return `Les fichiers de secrets (.env, .env.local…) ne sont ni lus ni écrits par l'agent. ${HUMAIN}`;
  }
  if (MIGRATION.test(commande)) {
    const inline = /\bDATABASE_URL=("([^"]*)"|'([^']*)'|(\S+))/.exec(commande);
    const url = inline ? (inline[2] ?? inline[3] ?? inline[4]) : env.DATABASE_URL;
    if (!url || url.includes("$")) {
      return `Migration refusée : impossible de vérifier que la base visée est locale. Écrivez DATABASE_URL=postgres://…@localhost/… dans la commande.`;
    }
    if (!hoteLocal(url)) {
      return `Migration refusée : la base visée n'est pas locale. La production se migre au déploiement, pas depuis l'agent. ${HUMAIN}`;
    }
  }
  if (COMMIT_OU_PUSH.test(commande)) {
    // Enregistrer du code non vérifié le ferait disparaître de « git status », donc du contrôle de fin de tour.
    let dossiers = [];
    try {
      dossiers = nonVerifies(projectDir);
    } catch {
      // Pas un dépôt git lisible : rien à comparer.
    }
    if (dossiers.length > 0) {
      return (
        `Commit et push refusés : le code de ${dossiers.join(", ")} n'a pas passé la barrière dans son état actuel. ` +
        `Lancez « npm run gate » dans ce dossier jusqu'au vert, puis recommencez. ` +
        `Si la barrière reste rouge, ne commitez pas : dites à l'utilisateur que le travail n'est pas vérifié, et pourquoi.`
      );
    }
  }
  return null;
}

/** Renvoie la raison du refus, ou null si l'action est permise. */
export function decide(event, context) {
  const input = event.tool_input ?? {};
  switch (event.tool_name) {
    case "Bash":
      return shell(input, context);
    case "Edit":
    case "Write":
    case "MultiEdit":
    case "NotebookEdit":
      return fichier(input, context);
    case "Read": {
      const rel = typeof input.file_path === "string" ? relatif(context.projectDir, input.file_path) : null;
      return rel && SECRETS.test(rel) ? `Les fichiers de secrets (${rel}) ne sont pas lus par l'agent. ${HUMAIN}` : null;
    }
    default:
      return null;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    // Entrée illisible : on refuse plutôt que de laisser passer sans contrôle.
    console.error("Garde-fou : entrée du hook illisible, action refusée.");
    process.exit(2);
  }
  const projectDir = process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd();
  const raison = decide(event, { projectDir, env: process.env });
  if (raison) {
    console.error(`Garde-fou : ${raison}`);
    process.exit(2);
  }
}
