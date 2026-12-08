import { beforeEach, describe, expect, test, vi } from "vitest";
import { clearOutbox, outboxMailer, readOutbox } from "./outbox";
import { resendMailer } from "./resend";

const mail = { to: "Alice@Test.local", subject: "Bonjour", text: "Texte" };

describe("boîte de test", () => {
  beforeEach(clearOutbox);

  test("garde les e-mails par destinataire, sans tenir compte de la casse", async () => {
    await outboxMailer().send(mail);
    await outboxMailer().send({ ...mail, to: "bob@test.local", subject: "Autre" });
    expect(readOutbox(" alice@test.local ").map((m) => m.subject)).toEqual(["Bonjour"]);
    expect(readOutbox("personne@test.local")).toEqual([]);
  });

  test("ne grossit pas sans limite", async () => {
    for (let i = 0; i < 520; i++) await outboxMailer().send({ ...mail, subject: `n°${i}` });
    const kept = readOutbox(mail.to);
    expect(kept).toHaveLength(500);
    expect(kept.at(-1)?.subject).toBe("n°519");
  });
});

describe("Resend", () => {
  test("envoie la requête attendue", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await resendMailer("cle-de-test", "Mon SaaS <bonjour@exemple.fr>", fetchImpl as unknown as typeof fetch).send(mail);

    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer cle-de-test");
    expect(JSON.parse(init.body as string)).toEqual({ from: "Mon SaaS <bonjour@exemple.fr>", ...mail });
  });

  test("un refus du fournisseur lève une erreur sans citer le destinataire", async () => {
    const fetchImpl = vi.fn(async () => new Response(`{"message":"rejected ${mail.to}"}`, { status: 422 }));
    const send = resendMailer("cle", "x@y.fr", fetchImpl as unknown as typeof fetch).send(mail);
    await expect(send).rejects.toThrow(/HTTP 422/);
    await expect(send).rejects.not.toThrow(/Alice/);
  });
});
