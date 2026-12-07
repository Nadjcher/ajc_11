"use client";

import { useActionState } from "react";
import { ui } from "@/components/ui";
import { createProjectAction, type FormState } from "./actions";
import { MAX_PROJECT_NAME } from "./input";

const initial: FormState = { error: null };

export function ProjectForm() {
  const [state, action, pending] = useActionState(createProjectAction, initial);
  return (
    <form action={action} className="grid gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${ui.label} min-w-0 flex-1`}>
          Nom du projet
          <input name="name" className={ui.field} maxLength={MAX_PROJECT_NAME} autoComplete="off" />
        </label>
        <button type="submit" disabled={pending} className={ui.primary}>Ajouter</button>
      </div>
      {state.error && <p role="alert" data-testid="erreur" className={ui.error}>{state.error}</p>}
    </form>
  );
}
