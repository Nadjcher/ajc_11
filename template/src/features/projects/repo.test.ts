import { beforeAll, describe, expect, test } from "vitest";
import { createLocalDb, type Db } from "@/db";
import { user } from "@/db/schema";
import { projectInput } from "./input";
import { createProject, deleteProject, listProjects } from "./repo";

let db: Db;
beforeAll(async () => {
  db = await createLocalDb();
  await db.insert(user).values([
    { id: "alice", name: "Alice", email: "alice@test.local" },
    { id: "bob", name: "Bob", email: "bob@test.local" },
  ]);
});

describe("isolation entre utilisateurs", () => {
  test("chacun ne voit que ses projets", async () => {
    const a = await createProject(db, "alice", { name: "Projet d'Alice" });
    await createProject(db, "bob", { name: "Projet de Bob" });

    expect((await listProjects(db, "alice")).map((p) => p.id)).toEqual([a.id]);
    expect((await listProjects(db, "bob")).map((p) => p.name)).toEqual(["Projet de Bob"]);
  });

  test("on ne peut pas supprimer le projet d'un autre", async () => {
    const [projetAlice] = await listProjects(db, "alice");

    expect(await deleteProject(db, "bob", projetAlice.id)).toBe(false);
    expect(await listProjects(db, "alice")).toHaveLength(1);

    expect(await deleteProject(db, "alice", projetAlice.id)).toBe(true);
    expect(await listProjects(db, "alice")).toHaveLength(0);
    expect(await deleteProject(db, "alice", projetAlice.id)).toBe(false);
  });
});

test("les projets les plus récents sont en tête, même créés dans la même milliseconde", async () => {
  await db.insert(user).values({ id: "chloe", name: "Chloé", email: "chloe@test.local" });
  const names = ["Un", "Deux", "Trois", "Quatre", "Cinq"];
  for (const name of names) await createProject(db, "chloe", { name });
  expect((await listProjects(db, "chloe")).map((p) => p.name)).toEqual([...names].reverse());
});

describe("validation de la saisie", () => {
  test("nettoie les espaces", () => {
    expect(projectInput.parse({ name: "  Site vitrine  " })).toEqual({ name: "Site vitrine" });
  });
  test.each([[""], ["   "], ["x".repeat(81)], [null], [undefined], [42]])("refuse %o", (name) => {
    expect(projectInput.safeParse({ name }).success).toBe(false);
  });
});
