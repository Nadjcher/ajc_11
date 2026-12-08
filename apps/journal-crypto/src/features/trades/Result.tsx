import { formatResult, resultSign } from "./format";

const colors = { gain: "text-emerald-700", perte: "text-red-700", neutre: "text-stone-700" };

/** Un résultat, signé et coloré. Le signe est écrit : la couleur seule ne porte pas l'information. */
export function Result({ value, testId }: { value: string; testId?: string }) {
  return <span data-testid={testId} className={`font-semibold tabular-nums ${colors[resultSign(value)]}`}>{formatResult(value)}</span>;
}
