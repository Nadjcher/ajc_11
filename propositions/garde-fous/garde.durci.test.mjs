// Règles ajoutées après l'essai en session réelle : commit sans barrière, scratchpad, lectures seules,
// documents validés, configuration critique, socle par le shell.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { empreinte } from "./empreinte.mjs";
import { decide } from "./garde.mjs";

const ctx = { projectDir: "/repo", env: {} };
const socle = { projectDir: "/repo", env: { USINE_SOCLE: "1" } };
const bash = (command, c = ctx) => decide({ tool_name: "Bash", tool_input: { command } }, c);
const write = (file_path, content = "x", c = ctx) => decide({ tool_name: "Write", tool_input: { file_path, content } }, c);
const edit = (file_path, old_string, new_string, c = ctx) => decide({ tool_name: "Edit", tool_input: { file_path, old_string, new_string } }, c);

const refuse = (label, value) => test(`refuse : ${label}`, () => assert.ok(value, "aurait dû être refusé"));
const permet = (label, value) => test(`permet : ${label}`, () => assert.equal(value, null));

/** Dépôt jetable avec une app x, pour les règles qui lisent le disque ou git. */
function depot() {
  const root = mkdtempSync(path.join(tmpdir(), "usine-garde-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
  const ecrire = (file, content) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), content);
  };
  git("init", "-q");
  git("config", "user.email", "test@test.local");
  git("config", "user.name", "Test");
  ecrire("apps/x/scripts/gate.sh", "#!/bin/sh\n");
  ecrire("apps/x/src/a.ts", "export const a = 1;\n");
  ecrire("apps/x/.gitignore", ".gate-ok\nnode_modules\n");
  ecrire("apps/x/package.json", JSON.stringify({ name: "x", scripts: { test: "vitest run", gate: "bash scripts/gate.sh" }, dependencies: { zod: "4.0.0" } }, null, 2));
  ecrire("apps/x/docs/brief.md", "Statut : validé\n\n# Brief\n\nTexte du brief.\n");
  ecrire("apps/x/docs/spec.md", "Statut : brouillon\n\n# Spec\n\nCe qui change par rapport à la version validée.\n");
  git("add", "-A");
  git("commit", "-qm", "init");
  const vert = () => writeFileSync(path.join(root, "apps/x/.gate-ok"), `${empreinte(path.join(root, "apps/x"))}\n`);
  return { root, ecrire, vert, c: { projectDir: root, env: {} }, fin: () => rmSync(root, { recursive: true, force: true }) };
}

// 1. Commit et push : seulement sur du code qui a passé la barrière dans cet état exact
{
  const d = depot();
  permet("commit quand rien n'a changé", bash('git commit -m "x"', d.c));
  d.ecrire("apps/x/docs/qa.md", "Verdict : LIVRABLE\n");
  permet("commit de documents seuls", bash('git add -A && git commit -m "rapport QA"', d.c));
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  refuse("commit de code sans barrière verte", bash('git add -A && git commit -m "x"', d.c));
  refuse("push de code sans barrière verte", bash("git push -u origin ma-branche", d.c));
  refuse("commit avec option globale de git", bash('git -C apps/x commit -m "x"', d.c));
  permet("consulter l'historique reste permis", bash("git log --oneline -5", d.c));
  d.ecrire("apps/x/.gate-ok", "0000\n");
  refuse("commit avec un témoin forgé", bash('git commit -am "x"', d.c));
  d.vert();
  permet("commit après barrière verte sur cet état", bash('git add -A && git commit -m "x"', d.c));
  permet("push après barrière verte sur cet état", bash("git push -u origin ma-branche", d.c));
  d.ecrire("apps/x/src/a.ts", "export const a = 3;\n");
  refuse("commit après une modification postérieure à la barrière", bash('git commit -am "x"', d.c));
  d.fin();
}

// 2. Dossier temporaire de session et commandes en lecture seule
permet("écrire dans le scratchpad de session", write("/tmp/claude-0/s/865376795802/scratchpad/essai.txt"));
permet("écrire dans un sous-dossier du scratchpad", write("/tmp/claude-1000/abc/scratchpad/notes/plan.md"));
refuse("écrire ailleurs dans /tmp", write("/tmp/ailleurs/essai.txt"));
refuse("sortir du scratchpad par ..", write("/tmp/claude-0/s/1/scratchpad/../../../../etc/passwd"));
refuse("un dossier qui imite le scratchpad hors de /tmp", write("/home/user/tmp/claude-0/scratchpad/a.txt"));
permet("lire deux hooks", bash("cat .claude/hooks/garde.mjs .claude/hooks/empreinte.mjs"));
permet("lancer les tests des hooks avec 2>&1", bash("node --test .claude/hooks/*.test.mjs 2>&1 | tail -12"));
permet("début d'un hook", bash("head -20 .claude/hooks/fin.mjs"));
permet("chercher dans la barrière sans bruit", bash("grep -n fail scripts/gate.sh 2>/dev/null"));
permet("annuler ses modifications puis simuler le hook de fin", bash("git checkout -- . ; echo '{}' | node .claude/hooks/fin.mjs"));
permet("calculer l'empreinte sans l'écrire", bash("node .claude/hooks/empreinte.mjs apps/x"));
permet("regarder le témoin", bash("cat apps/x/.gate-ok"));
refuse("forger le témoin en deux temps", bash("H=$(node .claude/hooks/empreinte.mjs .); echo $H > apps/x/.gate-ok"));
refuse("copier un témoin", bash("cp /tmp/ok apps/x/.gate-ok"));
refuse("écrire un hook derrière une lecture", bash("cat .claude/hooks/garde.mjs; echo x >> .claude/hooks/garde.mjs"));
refuse("écrire la barrière avec tee", bash("echo 'exit 0' | tee apps/x/scripts/gate.sh"));
refuse("rediriger vers la barrière malgré un 2>&1", bash("echo 'exit 0' 2>&1 > scripts/gate.sh"));

// 3a. Briefs et specs validés
{
  const d = depot();
  refuse("modifier le corps d'un brief validé", edit(path.join(d.root, "apps/x/docs/brief.md"), "Texte du brief.", "Autre texte.", d.c));
  refuse("réécrire un brief validé en brouillon", write(path.join(d.root, "apps/x/docs/brief.md"), "Statut : brouillon\n# Brief\n", d.c));
  permet("modifier une spec en brouillon qui parle de « version validée »", edit(path.join(d.root, "apps/x/docs/spec.md"), "Ce qui change", "Ce qui a changé", d.c));
  refuse("valider une spec en brouillon", edit(path.join(d.root, "apps/x/docs/spec.md"), "Statut : brouillon", "Statut : validé", d.c));
  permet("écrire un autre document de l'app", write(path.join(d.root, "apps/x/docs/qa.md"), "Verdict : LIVRABLE", d.c));
  d.fin();
}
refuse("réécrire une spec par le shell", bash("sed -i 's/CA-3/CA-4/' apps/x/docs/spec.md"));
refuse("écraser un brief par redirection", bash("echo '# Brief' > apps/x/docs/brief.md"));
permet("lire une spec", bash("grep -oE 'CA-[0-9]+' apps/x/docs/spec.md 2>/dev/null | sort -u"));

// 3b. Configuration critique
refuse("modifier la configuration ESLint", write("/repo/apps/x/eslint.config.mjs"));
refuse("modifier tsconfig.json", edit("/repo/apps/x/tsconfig.json", "a", '"strict": false'));
refuse("modifier la configuration Drizzle", write("/repo/apps/x/drizzle.config.ts"));
permet("socle : modifier la configuration ESLint", write("/repo/template/eslint.config.mjs", "x", socle));
{
  const d = depot();
  const paquet = path.join(d.root, "apps/x/package.json");
  refuse("neutraliser le script de test", edit(paquet, '"test": "vitest run"', '"test": "true"', d.c));
  refuse("réécrire package.json sans ses scripts", write(paquet, '{ "name": "x" }', d.c));
  refuse("rendre package.json illisible", write(paquet, "{", d.c));
  permet("ajouter une dépendance", edit(paquet, '"zod": "4.0.0"', '"zod": "4.0.0",\n    "stripe": "23.2.0"', d.c));
  permet("socle : modifier les scripts", edit(paquet, '"test": "vitest run"', '"test": "vitest run --coverage"', { projectDir: d.root, env: { USINE_SOCLE: "1" } }));
  d.fin();
}
permet("créer le package.json d'un dossier neuf", write("/repo/apps/y/package.json", '{ "scripts": { "test": "vitest run" } }'));
refuse("modifier les scripts par npm pkg", bash('npm pkg set scripts.test="true"'));
refuse("sed sur package.json", bash("sed -i 's/vitest run/true/' apps/x/package.json"));
refuse("écraser tsconfig.json", bash("echo '{}' > apps/x/tsconfig.json"));
permet("installer une dépendance prévue par la spec", bash("npm install stripe"));
permet("lire package.json", bash("cat apps/x/package.json"));

// 3c. Socle par le shell
refuse("écrire dans le socle par redirection", bash("echo x > template/src/app/page.tsx"));
refuse("écrire dans le socle par tee", bash("cat a.ts | tee template/src/a.ts"));
refuse("sed dans le socle", bash("sed -i 's/a/b/' template/src/app/page.tsx"));
refuse("copier vers le socle", bash("cp apps/x/src/a.ts template/src/a.ts"));
refuse("déplacer un fichier du socle", bash("mv template/src/a.ts apps/x/src/a.ts"));
refuse("restaurer une ancienne version du socle", bash("git checkout HEAD~3 -- template/src"));
refuse("entrer dans le socle pour y écrire", bash("cd template && echo x > src/a.ts"));
permet("créer une app depuis le socle", bash("cp -r template apps/nouvelle"));
permet("lire le socle", bash("cat template/src/app/page.tsx"));
permet("comparer une app au socle", bash("diff -r template/src apps/x/src 2>&1 | head"));
permet("lancer la barrière du socle", bash("cd template && npm run gate 2>&1 | tail -20"));
permet("un dossier d'app qui s'appelle autrement", bash("echo x > apps/x/src/template-mail.ts"));
permet("socle : écrire dans le socle par le shell", bash("sed -i 's/a/b/' template/src/app/page.tsx", socle));
