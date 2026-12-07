/** Au démarrage du serveur. Le contrôle lui-même est dans un fichier réservé à Node. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkStartup } = await import("./instrumentation-node");
    await checkStartup();
  }
}
