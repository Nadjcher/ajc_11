#!/usr/bin/env node
// Empreinte du code d'une app : change dès qu'un fichier de code change.
// La barrière l'écrit dans .gate-ok quand elle est verte ; le hook de fin la compare.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Documents et témoin exclus : seuls le code, la configuration et les tests comptent. */
export const HORS_EMPREINTE = /(^|\/)(docs\/|\.gate-ok$)|\.md$/;

export function fichiers(dir) {
  const out = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z", "--", "."], { cwd: dir, encoding: "utf8" });
  return out.split("\0").filter((f) => f && !HORS_EMPREINTE.test(f)).sort();
}

export function empreinte(dir) {
  const hash = createHash("sha256");
  for (const file of fichiers(dir)) {
    hash.update(file).update("\0");
    try {
      hash.update(readFileSync(path.join(dir, file)));
    } catch {
      hash.update("<absent>");
    }
    hash.update("\0");
  }
  return hash.digest("hex");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(`${empreinte(path.resolve(process.argv[2] ?? "."))}\n`);
}
