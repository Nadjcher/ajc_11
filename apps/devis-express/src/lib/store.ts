"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_QUOTE, parseQuote, type Quote } from "./quote";

const KEY = "devis-express:devis";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Quote } = { raw: null, value: EMPTY_QUOTE };

function read(): Quote {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Stockage indisponible (navigation privée stricte) : on garde la valeur en mémoire.
    return cache.value;
  }
  if (raw !== cache.raw) cache = { raw, value: parseQuote(raw) };
  return cache.value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function saveQuote(quote: Quote) {
  const raw = JSON.stringify(quote);
  cache = { raw, value: quote };
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // Voir read() : le devis reste utilisable pendant la session.
  }
  listeners.forEach((l) => l());
}

export function useQuote(): Quote {
  return useSyncExternalStore(subscribe, read, () => EMPTY_QUOTE);
}

const noop = () => () => {};
/** Faux pendant le rendu serveur et l'hydratation, vrai ensuite. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
