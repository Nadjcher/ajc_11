import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Sans service tiers : tout vient de l'app elle-même. Tout ajout (analytics, polices, paiement)
// doit élargir cette politique explicitement, ici.
// Compromis connu : 'unsafe-inline' sur les scripts, exigé par le rendu statique de Next.js. Cette politique
// borne donc les origines et l'encadrement, mais n'arrête pas un script injecté dans la page : la défense
// contre l'injection reste l'échappement systématique de React (jamais de dangerouslySetInnerHTML).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  poweredByHeader: false,
  // Paquets natifs ou WASM : chargés tels quels par Node, pas empaquetés.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
