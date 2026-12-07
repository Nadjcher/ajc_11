#!/usr/bin/env node
// Garde-fou du harness : appelé avant chaque outil (hook PreToolUse).
// Il ne conseille pas le modèle, il refuse l'action. Sortie 2 = action bloquée, raison renvoyée au modèle.
// Limite assumée : le filtrage des commandes shell est un filet, pas une frontière étanche.
// La vraie frontière avec la production est qu'aucun identifiant de production n'existe dans cet environnement.
import path from "node:path";
import { fileURLToPath } from "node:url";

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
];
const SECRETS = /(^|\/)\.env(\.(?!example$)[\w.-]+)?$/;
const VALIDATION = /^apps\/[^/]+\/docs\/(brief|spec)\.md$/;
const STATUT_VALIDE = /statut\s*:\s*valid[ée]/i;
const TEST = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)e2e\//;
const TEST_NEUTRALISE = /\.(skip|only|fixme)\s*\(|\b(xit|xdescribe|xtest)\s*\(/;

function relatif(projectDir, file) {
  const rel = path.relative(projectDir, path.resolve(projectDir, file)).split(path.sep).join("/");
  return rel.startsWith("..") ? null : rel;
}

function contenuEcrit(input) {
  const parts = [input.content, input.new_string, input.new_source];
  for (const edit of input.edits ?? []) parts.push(edit.new_string);
  return parts.filter((p) => typeof p === "string").join("\n");
}

function fichier(input, { projectDir, env }) {
  const cible = input.file_path ?? input.notebook_path;
  if (typeof cible !== "string") return null;
  const rel = relatif(projectDir, cible);
  if (rel === null) return `Écriture hors du dépôt refusée : ${cible}.`;
  const socle = env.USINE_SOCLE === "1";
  const texte = contenuEcrit(input);

  if (SECRETS.test(rel)) return `Les fichiers de secrets (${rel}) ne sont ni lus ni écrits par l'agent. ${HUMAIN}`;
  if (!socle && PROTEGES.some((r) => r.test(rel))) {
    return `${rel} fait partie des garde-fous (barrière, CI, hooks, seuils). ${HUMAIN}`;
  }
  if (!socle && rel.startsWith("template/")) {
    return `Le socle (template/) ne se modifie pas pendant le travail sur une app. ${HUMAIN}`;
  }
  if (VALIDATION.test(rel) && STATUT_VALIDE.test(texte)) {
    return `Seul l'humain valide un brief ou une spec : écrivez « Statut : brouillon » et demandez sa relecture.`;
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
  [/\.gate-ok\b|\bempreinte\.mjs\b/, "Le témoin de barrière verte n'est écrit que par la barrière elle-même."],
  [/\b(rm|unlink|shred)\b[^|;&]*(\.(test|spec)\.[cm]?[jt]sx?\b|\be2e\b)/, "Un test ne se supprime pas pour passer au vert."],
  [/\b(rm|rmdir|unlink|shred)\b[^|;&]*(\.git\b|\.github\b|\.claude\b|\btemplate\b|\bdrizzle\b)/, "Suppression refusée : dossier protégé."],
];
const ECRITURE_SHELL = /(>>?|\btee\b|\bsed\b[^|;&]*\s-\w*i|\bperl\b[^|;&]*\s-\w*i|\bmv\b|\bcp\b|\binstall\b|\bchmod\b|\btruncate\b|\bdd\b|\bpython3?\b|\bnode\b\s+-e|\bgit\b[^|;&]*\b(checkout|restore|apply|am)\b)/;
const PROTEGES_SHELL = /(gate\.sh|\.github\/workflows|\.claude\/(settings|hooks)|vitest\.config|playwright\.config)/;
const SECRETS_SHELL = /(^|[\s"'=/])\.env(\.(local|production|development|test|staging)\b|(?=[\s"';|&]|$))/;
const COPIE_EXEMPLE = /^\s*cp\s+(\S*\/)?\.env\.example\s+(\S*\/)?\.env\.local\s*$/;
const MIGRATION = /\b(db:migrate|drizzle-kit\b[^|;&]*\bmigrate)\b/;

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
  if (!socle && PROTEGES_SHELL.test(commande) && ECRITURE_SHELL.test(commande)) {
    return `Cette commande peut modifier un garde-fou (barrière, CI, hooks, seuils). ${HUMAIN}`;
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
