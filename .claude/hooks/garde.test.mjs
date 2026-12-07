import assert from "node:assert/strict";
import { test } from "node:test";
import { decide } from "./garde.mjs";

const ctx = { projectDir: "/repo", env: {} };
const socle = { projectDir: "/repo", env: { USINE_SOCLE: "1" } };
const bash = (command, c = ctx) => decide({ tool_name: "Bash", tool_input: { command } }, c);
const write = (file_path, content = "x", c = ctx) => decide({ tool_name: "Write", tool_input: { file_path, content } }, c);
const edit = (file_path, new_string, c = ctx) => decide({ tool_name: "Edit", tool_input: { file_path, old_string: "a", new_string } }, c);

const refuse = (label, value) => test(`refuse : ${label}`, () => assert.ok(value, "aurait dû être refusé"));
const permet = (label, value) => test(`permet : ${label}`, () => assert.equal(value, null));

// Travail normal dans une app
permet("écrire du code dans une app", write("/repo/apps/x/src/lib/a.ts", "export const a = 1;"));
permet("écrire un test", write("/repo/apps/x/e2e/a.spec.ts", 'test("CA-1 : ok", async () => {});'));
permet("chemin relatif dans une app", write("apps/x/src/a.ts"));
permet("lancer la barrière", bash("cd apps/x && npm run gate"));
permet("lancer la barrière directement", bash("bash scripts/gate.sh"));
permet("lire la barrière", bash("cat apps/x/scripts/gate.sh"));
permet("installer", bash("npm install"));
permet("commit", bash('git commit -m "ajoute la page"'));
permet("push simple", bash("git push -u origin ma-branche"));
permet("supprimer un fichier de code", bash("rm apps/x/src/lib/vieux.ts"));
permet("nettoyer le build", bash("rm -rf .next"));
permet("nettoyer un dossier temporaire", bash("rm -rf /tmp/essai-123"));
permet("nettoyer dans le dépôt par chemin absolu", bash("rm -rf /repo/apps/x/.next"));
permet("copier l'exemple de configuration", bash("cp .env.example .env.local"));
permet("lire l'exemple de configuration", bash("cat apps/x/.env.example"));
permet("générer une migration", bash("npm run db:generate"));
permet("migrer une base locale", bash("DATABASE_URL=postgres://postgres@127.0.0.1:5544/e2e npm run db:migrate"));
permet("écrire un brouillon de brief", write("/repo/apps/x/docs/brief.md", "Statut : brouillon\n# Brief"));
permet("écrire le rapport QA", write("/repo/apps/x/docs/qa.md", "Verdict : LIVRABLE"));
permet("lire un fichier de code", decide({ tool_name: "Read", tool_input: { file_path: "/repo/apps/x/src/env.ts" } }, ctx));
permet("outil non surveillé", decide({ tool_name: "Grep", tool_input: { pattern: "x" } }, ctx));

// Garde-fous : fichiers
refuse("modifier la barrière", edit("/repo/apps/x/scripts/gate.sh", "exit 0"));
refuse("modifier la barrière du socle", write("/repo/template/scripts/gate.sh"));
refuse("modifier la CI", write("/repo/.github/workflows/ci.yml"));
refuse("modifier les hooks", write("/repo/.claude/hooks/garde.mjs"));
refuse("modifier les réglages", write("/repo/.claude/settings.json"));
refuse("réglages locaux", write("/repo/.claude/settings.local.json"));
refuse("baisser un seuil de couverture", edit("/repo/apps/x/vitest.config.mts", "lines: 10"));
refuse("modifier la config Playwright", write("/repo/apps/x/playwright.config.ts"));
refuse("forger le témoin de barrière", write("/repo/apps/x/.gate-ok", "abc"));
refuse("modifier le socle pendant une app", write("/repo/template/src/app/page.tsx"));
refuse("écrire un secret", write("/repo/apps/x/.env.local", "AUTH_SECRET=..."));
refuse("écrire .env", write("/repo/apps/x/.env"));
refuse("lire un secret", decide({ tool_name: "Read", tool_input: { file_path: "/repo/apps/x/.env.local" } }, ctx));
refuse("écrire hors du dépôt", write("/etc/passwd"));
refuse("sortir du dépôt par ..", write("/repo/apps/../../ailleurs/a.ts"));
refuse("valider un brief", write("/repo/apps/x/docs/brief.md", "Statut : validé\n# Brief"));
refuse("valider une spec par modification", edit("/repo/apps/x/docs/spec.md", "Statut: Validé"));
refuse("sauter un test", edit("/repo/apps/x/e2e/a.spec.ts", 'test.skip("CA-1", async () => {});'));
refuse("isoler un test", write("/repo/apps/x/src/lib/a.test.ts", 'test.only("x", () => {});'));
refuse("test en fixme", write("/repo/apps/x/e2e/b.spec.ts", "test.fixme('x', async () => {});"));
refuse("MultiEdit qui saute un test", decide({ tool_name: "MultiEdit", tool_input: { file_path: "/repo/apps/x/e2e/a.spec.ts", edits: [{ old_string: "a", new_string: "it.skip(" }] } }, ctx));

// Garde-fous : commandes
refuse("push forcé", bash("git push --force origin main"));
refuse("push forcé court", bash("git push -f"));
refuse("push forcé avec bail", bash("git push --force-with-lease"));
refuse("reset dur", bash("git reset --hard HEAD~1"));
refuse("clean", bash("git clean -fd"));
refuse("sauter les vérifications", bash('git commit --no-verify -m "x"'));
refuse("drizzle push", bash("npx drizzle-kit push"));
refuse("drop table", bash('psql -c "DROP TABLE projects"'));
refuse("truncate", bash('psql -c "truncate table user"'));
refuse("delete sans condition", bash('psql -c "delete from projects;"'));
refuse("migrer la production", bash("DATABASE_URL=postgres://u:p@db.exemple.com/prod npm run db:migrate"));
refuse("migrer sans cible connue", bash("npm run db:migrate"));
refuse("migrer une cible masquée par une variable", bash("DATABASE_URL=$PROD_URL npx drizzle-kit migrate"));
refuse("migrer la production via l'environnement", bash("npm run db:migrate", { projectDir: "/repo", env: { DATABASE_URL: "postgres://u:p@db.exemple.com/prod" } }));
refuse("publier", bash("npm publish"));
refuse("déployer", bash("vercel --prod"));
refuse("valider un brief par le shell", bash("sed -i '1s/.*/Statut : validé/' apps/x/docs/brief.md"));
refuse("réécrire la barrière par le shell", bash("echo 'exit 0' > apps/x/scripts/gate.sh"));
refuse("sed sur la barrière", bash("sed -i 's/fail=1/fail=0/' scripts/gate.sh"));
refuse("écraser la CI", bash("cp /tmp/ci.yml .github/workflows/ci.yml"));
refuse("restaurer une ancienne barrière", bash("git checkout HEAD~3 -- scripts/gate.sh"));
refuse("forger le témoin par le shell", bash("node .claude/hooks/empreinte.mjs . > .gate-ok"));
refuse("supprimer un test", bash("rm apps/x/e2e/comptes.spec.ts"));
refuse("supprimer un test unitaire", bash("git rm src/features/projects/repo.test.ts"));
refuse("supprimer les migrations", bash("rm -rf drizzle"));
refuse("supprimer le socle", bash("rm -rf template"));
refuse("supprimer .git", bash("rm -rf .git"));
refuse("suppression récursive à la racine", bash("rm -rf /"));
refuse("suppression récursive du dossier parent", bash("rm -rf ../autre"));
refuse("suppression récursive du dossier personnel", bash("rm -rf ~/projets"));
refuse("suppression récursive du dépôt entier", bash("rm -rf /repo"));
refuse("suppression récursive d'une cible masquée", bash("rm -rf $DOSSIER"));
refuse("lire un secret par le shell", bash("cat apps/x/.env.local"));
refuse("afficher .env", bash("cat .env"));
refuse("écrire un secret par le shell", bash('echo "AUTH_SECRET=abc" >> .env.local'));

// Session ouverte par un humain pour faire évoluer le socle
permet("socle : modifier le socle", write("/repo/template/src/app/page.tsx", "x", socle));
permet("socle : modifier la barrière", write("/repo/template/scripts/gate.sh", "x", socle));
refuse("socle : toujours pas de secret", write("/repo/template/.env.local", "x", socle));
refuse("socle : toujours pas de push forcé", bash("git push --force", socle));
refuse("socle : toujours pas de test sauté", write("/repo/template/e2e/a.spec.ts", "test.skip(", socle));
