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
    const a = (await createProject(db, "alice", { name: "Projet d'Alice" })) as { id: string };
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

describe("limite du plan gratuit", () => {
  test("refuse au-delà de la limite, sans toucher aux autres utilisateurs", async () => {
    await db.insert(user).values([
      { id: "dora", name: "Dora", email: "dora@test.local" },
      { id: "eric", name: "Éric", email: "eric@test.local" },
    ]);
    expect(await createProject(db, "dora", { name: "1" }, 2)).toMatchObject({ name: "1" });
    expect(await createProject(db, "dora", { name: "2" }, 2)).toMatchObject({ name: "2" });
    expect(await createProject(db, "dora", { name: "3" }, 2)).toBe("limite");
    expect(await listProjects(db, "dora")).toHaveLength(2);

    expect(await createProject(db, "eric", { name: "1" }, 2)).toMatchObject({ name: "1" });
    // Sans limite (plan Pro) : rien ne bloque.
    expect(await createProject(db, "dora", { name: "3" })).toMatchObject({ name: "3" });
  });

  test("des créations simultanées ne dépassent pas la limite", async () => {
    await db.insert(user).values({ id: "fred", name: "Fred", email: "fred@test.local" });
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => createProject(db, "fred", { name: `p${i}` }, 3)));
    expect(results.filter((r) => r === "limite")).toHaveLength(5);
    expect(await listProjects(db, "fred")).toHaveLength(3);
  });
});

describe("validation de la saisie", () => {
  test("nettoie les espaces", () => {
    expect(projectInput.parse({ name: "  Site vitrine  " })).toEqual({ name: "Site vitrine" });
  });
  test.each([[""], ["   "], ["x".repeat(81)], [null], [undefined], [42]])("refuse %o", (name) => {
    expect(projectInput.safeParse({ name }).success).toBe(false);
  });
});
