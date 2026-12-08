"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

/**
 * Next garde la page précédente cachée dans le DOM, avec son état : une saisie
 * abandonnée y reviendrait à la visite suivante. Chaque fois que la page est
 * cachée, on change la clé pour repartir des valeurs enregistrées.
 */
export function FreshOnShow({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  useEffect(() => () => setVisit((v) => v + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
