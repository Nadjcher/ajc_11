"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/auth/session";
import { getDb } from "@/db";
import { projectInput } from "./input";
import * as repo from "./repo";

export type FormState = { error: string | null };

export async function createProjectAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = projectInput.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await repo.createProject(await getDb(), user.id, parsed.data);
  revalidatePath("/app");
  return { error: null };
}

export async function deleteProjectAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;

  await repo.deleteProject(await getDb(), user.id, id.data);
  revalidatePath("/app");
}
