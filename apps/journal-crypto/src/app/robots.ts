import type { MetadataRoute } from "next";

/** Seules les pages publiques sont proposées aux moteurs de recherche. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/app", "/api", "/dev", "/reinitialisation", "/mot-de-passe-oublie"] } };
}
