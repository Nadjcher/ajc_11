// Outil d'essai, à ne pas installer : prouve que redirige.mjs fait bien charger les hooks proposés.
// Les hooks en place refusent le scratchpad ; les hooks proposés le permettent.
import path from "node:path";

const { decide } = await import(path.resolve(".claude/hooks/garde.mjs"));
const raison = decide(
  { tool_name: "Write", tool_input: { file_path: "/tmp/claude-0/s/1/scratchpad/a.txt", content: "x" } },
  { projectDir: "/repo", env: {} },
);
console.log(raison === null ? "hooks proposés chargés" : "hooks en place chargés");
