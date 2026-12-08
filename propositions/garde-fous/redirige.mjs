// Outil d'essai, à ne pas installer : fait tourner les tests existants de .claude/hooks/
// contre garde.mjs et fin.mjs de ce dossier, sans toucher aux hooks en place.
// Usage : node --import ./propositions/garde-fous/redirige.mjs .claude/hooks/garde.test.mjs
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    const resolu = nextResolve(specifier, context);
    const trouve = /\/\.claude\/hooks\/(garde|fin)\.mjs$/.exec(resolu.url);
    return trouve ? { ...resolu, url: new URL(`./${trouve[1]}.mjs`, import.meta.url).href } : resolu;
  },
});
