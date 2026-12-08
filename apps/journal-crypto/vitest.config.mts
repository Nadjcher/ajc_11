import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    // Un test isolé ou sauté ne passe pas, même en local.
    allowOnly: false,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    coverage: {
      provider: "v8",
      // La logique métier et l'accès aux données doivent être testés ; l'interface l'est par les tests navigateur.
      include: ["src/features/**/{repo,input,events,format}.ts", "src/lib/**/*.ts", "src/env.ts", "src/auth/throttle.ts"],
      exclude: ["**/*.test.ts"],
      thresholds: { lines: 90, functions: 90, branches: 80 },
      reporter: ["text-summary"],
    },
  },
});
