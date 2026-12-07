"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/auth/session";
import { getDb } from "@/db";
import { FREE_PROJECT_LIMIT, LIMIT_MESSAGE } from "@/features/billing/plan";
import { getSubscription, isPro } from "@/features/billing/repo";
import { getBilling } from "@/lib/billing";
import { projectInput } from "./input";
import * as repo from "./repo";

export type FormState = { error: string | null };

export async function createProjectAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = projectInput.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = await getDb();
  // Sans paiement configuré, il n'y a pas de plans : aucune limite.
  const limited = getBilling() !== null && !isPro(await getSubscription(db, user.id));
  const created = await repo.createProject(db, user.id, parsed.data, limited ? FREE_PROJECT_LIMIT : undefined);
  if (created === "limite") return { error: LIMIT_MESSAGE };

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
