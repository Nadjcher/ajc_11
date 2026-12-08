type Level = "info" | "warn" | "error";

function serialize(value: unknown): unknown {
  if (value instanceof Error) return { name: value.name, message: value.message, stack: value.stack };
  return value;
}

function log(level: Level, event: string, data?: Record<string, unknown>) {
  const entry: Record<string, unknown> = { time: new Date().toISOString(), level, event };
  for (const [key, value] of Object.entries(data ?? {})) entry[key] = serialize(value);
  // Une ligne JSON par événement : lisible par n'importe quel collecteur de journaux.
  console[level](JSON.stringify(entry));
}

/** Ne jamais y passer de mot de passe, de jeton ni de contenu saisi par l'utilisateur. */
export const logger = {
  info: (event: string, data?: Record<string, unknown>) => log("info", event, data),
  warn: (event: string, data?: Record<string, unknown>) => log("warn", event, data),
  error: (event: string, data?: Record<string, unknown>) => log("error", event, data),
};
