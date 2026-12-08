import { Fragment } from "react";
import { formatResult, resultSign } from "./format";

const colors = { gain: "text-emerald-700", perte: "text-red-700", neutre: "text-stone-700" };

/**
 * Un résultat, signé et coloré. Le signe est écrit : la couleur seule ne porte pas l'information.
 * Un très grand nombre peut passer à la ligne, mais seulement entre deux groupes de milliers.
 */
export function Result({ value, testId }: { value: string; testId?: string }) {
  const groups = formatResult(value).split("\u202f");
  return (
    <span data-testid={testId} className={`min-w-0 max-w-full font-semibold tabular-nums ${colors[resultSign(value)]}`}>
      {groups.map((group, i) => (
        <Fragment key={i}>
          {i > 0 && <>{"\u202f"}<wbr /></>}
          {group}
        </Fragment>
      ))}
    </span>
  );
}
