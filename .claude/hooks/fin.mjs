#!/usr/bin/env node
// Hook de fin de tour (Stop) : « terminé » veut dire barrière verte, et c'est vérifié ici, pas promis dans le prompt.
// Si le code d'une app a changé depuis sa dernière barrière verte, le tour ne se termine pas en silence.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { empreinte, HORS_EMPREINTE } from "./empreinte.mjs";

function projets(root) {
  const dirs = ["template"];
  const apps = path.join(root, "apps");
  if (existsSync(apps)) for (const name of readdirSync(apps)) dirs.push(`apps/${name}`);
  return dirs.filter((d) => existsSync(path.join(root, d, "scripts", "gate.sh")));
}

/** Vrai si du code (pas seulement des documents) a changé dans ce dossier depuis le dernier commit. */
function modifie(root, dir) {
  const out = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--no-renames", "-z", "--", dir], {
    cwd: root,
    encoding: "utf8",
  });
  return out.split("\0").some((line) => line.length > 3 && !HORS_EMPREINTE.test(line.slice(3)));
}

/** Renvoie les dossiers dont le code a changé sans barrière verte depuis. */
export function nonVerifies(root) {
  return projets(root).filter((dir) => {
    if (!modifie(root, dir)) return false;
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
        `Si vous ne pouvez pas, terminez en disant explicitement à l'utilisateur que le travail n'est pas vérifié, et pourquoi.`,
    );
    process.exit(2);
  }
}
