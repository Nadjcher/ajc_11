import { expect, test, watchConsole } from "./helpers";

test("l'accueil se charge sans erreur console", async ({ page }) => {
  const errors = watchConsole(page);
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Commencer gratuitement" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("les en-têtes de sécurité sont posés", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["content-security-policy"]).toContain("form-action 'self'");
  expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("le point de santé répond et vérifie la base", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("une page inconnue renvoie 404", async ({ page }) => {
  const response = await page.goto("/nexiste-pas");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Page introuvable")).toBeVisible();
});

test("la page d'accueil ne promet ni résultat garanti, ni témoignage, ni chiffre client inventé", async ({ page }) => {
  // Garde-fou éditorial : la page d'accueil se construit avec l'app, elle ne promet que ce qui est livré.
  await page.goto("/");
  const texte = await page.locator("body").innerText();
  expect(texte).not.toMatch(/garanti|devenez riche|témoignage|nous font confiance|\d+\s?% de nos (clients|utilisateurs)|n°\s?1/i);
});
