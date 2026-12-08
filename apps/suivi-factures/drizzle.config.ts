import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  // Le même fichier que celui lu par l'application : une table oubliée ici ne peut pas exister là-bas.
  schema: "./src/db/schema.ts",
  // DRIZZLE_OUT : utilisé par la barrière pour vérifier, dans une copie, qu'aucune migration ne manque.
  out: process.env.DRIZZLE_OUT ?? "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
