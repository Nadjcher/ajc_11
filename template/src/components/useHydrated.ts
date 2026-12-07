"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * Faux pendant le rendu serveur et l'hydratation, vrai ensuite.
 * Un formulaire client reste désactivé tant que c'est faux : sinon un clic précoce l'enverrait
 * de façon classique, mot de passe dans l'URL.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
