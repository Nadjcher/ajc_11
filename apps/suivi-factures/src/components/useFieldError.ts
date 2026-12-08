"use client";

import { useId, useState } from "react";

/**
 * L'erreur d'un formulaire et le champ fautif. Le champ est marqué pour tout le monde : contour d'alerte à l'écran
 * (`aria-invalid` est stylé par `ui.field`) et annonce par les lecteurs d'écran, reliée au message.
 */
export function useFieldError() {
  const id = useId();
  const [state, setState] = useState({ message: "", field: "" });
  return {
    message: state.message,
    messageId: id,
    /** Affiche le message ; `field` est le `name` du champ fautif, s'il y en a un seul. Renvoie `undefined` pour s'écrire `return fail(…)`. */
    fail: (message: string, field = ""): void => setState({ message, field }),
    clear: (): void => setState({ message: "", field: "" }),
    /** Dès que l'utilisateur corrige, le champ n'est plus marqué ; le message reste jusqu'au prochain envoi. */
    unmark: (): void => setState((current) => (current.field ? { ...current, field: "" } : current)),
    /** À étaler sur le champ : `<input name="email" {...mark("email")} />`. */
    mark: (name: string) => (state.field === name ? { "aria-invalid": true as const, "aria-describedby": id } : {}),
  };
}
