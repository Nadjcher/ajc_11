// Le contrôle de fin de tour ne s'arrête plus à « git status » : un commit pas encore poussé compte aussi.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { empreinte } from "./empreinte.mjs";
import { nonVerifies } from "./fin.mjs";

/** Dépôt jetable relié à un dépôt distant local, branche poussée et suivie. */
function depot() {
  const base = mkdtempSync(path.join(tmpdir(), "usine-fin-"));
  const root = path.join(base, "travail");
  const distant = path.join(base, "distant.git");
  mkdirSync(root);
  const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
  const ecrire = (file, content) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), content);
  };
  execFileSync("git", ["init", "-q", "--bare", distant], { stdio: "pipe" });
  git("init", "-q", "-b", "travail");
  git("config", "user.email", "test@test.local");
  git("config", "user.name", "Test");
  ecrire("apps/x/scripts/gate.sh", "#!/bin/sh\n");
  ecrire("apps/x/src/a.ts", "export const a = 1;\n");
  ecrire("apps/x/.gitignore", ".gate-ok\nnode_modules\n");
  git("add", "-A");
  git("commit", "-qm", "init");
  git("remote", "add", "origin", distant);
  git("push", "-q", "-u", "origin", "travail");
  const commit = (message) => {
    git("add", "-A");
    git("commit", "-qm", message);
  };
  const vert = () => writeFileSync(path.join(root, "apps/x/.gate-ok"), `${empreinte(path.join(root, "apps/x"))}\n`);
  return { root, git, ecrire, commit, vert, fin: () => rmSync(base, { recursive: true, force: true }) };
}

test("une branche entièrement poussée n'exige rien, même sans témoin", () => {
  const d = depot();
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});

test("du code commité mais pas poussé, sans barrière verte, est signalé", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  d.commit("code non vérifié");
  assert.deepEqual(nonVerifies(d.root), ["apps/x"]);
  d.fin();
});

test("du code commité après une barrière verte sur cet état n'est pas signalé", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  d.vert();
  d.commit("code vérifié");
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});

test("un commit de documents seuls n'exige pas la barrière", () => {
  const d = depot();
  d.ecrire("apps/x/docs/qa.md", "Verdict : LIVRABLE\n");
  d.commit("rapport QA");
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});

test("une fois poussé, le code ne réclame plus de témoin", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  d.vert();
  d.commit("code vérifié");
  d.git("push", "-q");
  rmSync(path.join(d.root, "apps/x/.gate-ok"));
  assert.deepEqual(nonVerifies(d.root), []);
  d.fin();
});

test("un témoin d'avant le commit ne couvre pas un commit suivant non vérifié", () => {
  const d = depot();
  d.ecrire("apps/x/src/a.ts", "export const a = 2;\n");
  d.vert();
  d.commit("code vérifié");
  d.ecrire("apps/x/src/a.ts", "export const a = 3;\n");
  d.commit("code non vérifié");
  assert.deepEqual(nonVerifies(d.root), ["apps/x"]);
  d.fin();
});
