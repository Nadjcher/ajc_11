import { z } from "zod";

export const MAX_PROJECT_NAME = 80;

export const projectInput = z.object({
  name: z
    .string({ error: "Le nom est obligatoire." })
    .trim()
    .min(1, "Le nom est obligatoire.")
    .max(MAX_PROJECT_NAME, `Le nom dépasse ${MAX_PROJECT_NAME} caractères.`),
});

export type ProjectInput = z.infer<typeof projectInput>;
