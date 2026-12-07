import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { empreinte } from "./empreinte.mjs";
import { nonVerifies } from "./fin.mjs";

function depot() {
  const root = mkdtempSync(path.join(tmpdir(), "usine-"));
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
  ecrire("apps/x/docs/brief.md", "Statut : brouillon\n");
  ecrire("apps/x/.gitignore", ".gate-ok\nnode_modules\n");
  git("add", "-A");
  git("commit", "-qm", "init");
  const vert = () => writeFileSync(path.join(root, "apps/x/.gate-ok"), `${empreinte(path.join(root, "apps/x"))}\n`);
  return { root, ecrire, vert, fin: () => rmSync(root, { recursive: true, force: true }) };
}

test("rien à signaler quand rien n'a changé", () => {
  const d = depot();
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});

test("du code modifié sans barrière verte est signalé", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  assert.deepEqual(nonVerifies(d.root), ["apps/x"]);
  d.fin();
});

test("un nouveau fichier de code est signalé", () => {
  const d = depot();
  d.ecrire("apps/x/src/b.ts", "export const b = 1;\n");
  assert.deepEqual(nonVerifies(d.root), ["apps/x"]);
  d.fin();
});

test("après une barrière verte sur cet état exact, plus rien à signaler", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  d.vert();
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});

test("une modification après la barrière verte est signalée", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  d.vert();
  d.ecrire("apps/x/src/a.ts", "export const a = 3;\n");
  assert.deepEqual(nonVerifies(d.root), ["apps/x"]);
  d.fin();
});

test("un témoin forgé ne trompe pas le contrôle", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  d.ecrire("apps/x/.gate-ok", "0000\n");
  assert.deepEqual(nonVerifies(d.root), ["apps/x"]);
  d.fin();
});

test("modifier seulement des documents n'exige pas la barrière", () => {
  const d = depot();
  d.ecrire("apps/x/docs/brief.md", "Statut : brouillon\nplus de texte\n");
  d.ecrire("apps/x/docs/spec.md", "nouveau\n");
  d.ecrire("apps/x/NOTES.md", "nouveau\n");
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});

test("un dossier sans barrière (app pas encore construite) est ignoré", () => {
  const d = depot();
  d.ecrire("apps/y/docs/brief.md", "Statut : brouillon\n");
  d.ecrire("apps/y/src/a.ts", "x\n");
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});
