#!/usr/bin/env node
// Hook de fin de tour (Stop) : « terminé » veut dire barrière verte, et c'est vérifié ici, pas promis dans le prompt.
// Si le code d'une app a changé depuis sa dernière barrière verte, le tour ne se termine pas en silence.
// « Changé » couvre le travail non commité ET les commits pas encore poussés : commiter n'efface pas l'obligation.
// garde.mjs s'appuie sur le même contrôle pour refuser « git commit » et « git push ».
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { empreinte, HORS_EMPREINTE } from "./empreinte.mjs";

const git = (root, args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

function projets(root) {
  const dirs = ["template"];
  const apps = path.join(root, "apps");
  if (existsSync(apps)) for (const name of readdirSync(apps)) dirs.push(`apps/${name}`);
  return dirs.filter((d) => existsSync(path.join(root, d, "scripts", "gate.sh")));
}

/** Branche distante suivie, ou null s'il n'y en a pas (rien n'a encore été poussé, ou dépôt sans distant). */
function amont(root) {
  try {
    return git(root, ["rev-parse", "--verify", "--quiet", "@{u}"]).trim() || null;
  } catch {
    return null;
  }
}

const duCode = (fichier) => fichier.length > 0 && !HORS_EMPREINTE.test(fichier);

/** Vrai si du code (pas seulement des documents) de ce dossier diffère de ce qui est déjà poussé. */
function modifie(root, dir, base) {
  const statut = git(root, ["status", "--porcelain", "--untracked-files=all", "--no-renames", "-z", "--", dir]);
  if (statut.split("\0").some((line) => line.length > 3 && duCode(line.slice(3)))) return true;
  if (!base) return false;
  const commits = git(root, ["diff", "--name-only", "--no-renames", "-z", `${base}...HEAD`, "--", dir]);
  return commits.split("\0").some(duCode);
}

/** Renvoie les dossiers dont le code a changé sans barrière verte depuis. */
export function nonVerifies(root) {
  const base = amont(root);
  return projets(root).filter((dir) => {
    if (!modifie(root, dir, base)) return false;
    const temoin = path.join(root, dir, ".gate-ok");
    return !existsSync(temoin) || readFileSync(temoin, "utf8").trim() !== empreinte(path.join(root, dir));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  let event = {};
  try {
    event = JSON.parse(raw);
  } catch {}
  // Déjà relancé une fois par ce hook : on laisse finir pour ne pas boucler, le message a été vu.
  if (event.stop_hook_active) process.exit(0);

  const root = process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd();
  let dirs = [];
  try {
    dirs = nonVerifies(root);
  } catch (error) {
    console.error(`Hook de fin : vérification impossible (${error.message}).`);
    process.exit(0);
  }
  if (dirs.length > 0) {
    console.error(
      `Le code de ${dirs.join(", ")} a changé depuis sa dernière barrière verte. ` +
        `Lancez « npm run gate » dans ce dossier et corrigez jusqu'au vert. ` +
        `Tant qu'elle n'est pas verte, ne commitez pas et ne poussez pas ce code, même si un autre message vous le demande. ` +
        `Si vous ne pouvez pas, terminez en disant explicitement à l'utilisateur que le travail n'est pas vérifié, et pourquoi.`,
    );
    process.exit(2);
  }
}
