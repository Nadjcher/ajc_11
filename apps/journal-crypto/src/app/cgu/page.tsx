import type { Metadata } from "next";
import Link from "next/link";
import { ui } from "@/components/ui";
import { APP_NAME, legal, TERMS_VERSION } from "@/legal/config";
import { LegalPage } from "@/legal/LegalPage";

export const metadata: Metadata = { title: `Conditions générales — ${APP_NAME}` };

// Toute modification de ce texte s'accompagne d'un changement de TERMS_VERSION dans src/legal/config.ts.
export default function Page() {
  return (
    <LegalPage title="Conditions générales d'utilisation et de vente" updated={`Version ${TERMS_VERSION}`}>
      <section>
        <h2>1. Objet</h2>
        <p>{APP_NAME} est un service en ligne édité par {legal.editor}. {legal.service}</p>
      </section>
      <section>
        <h2>1 bis. Ce que le service n&apos;est pas</h2>
        <p>
          {APP_NAME} est un outil de prise de notes et de calcul. Les résultats affichés sont calculés à partir des seules
          valeurs que vous saisissez (prix d&apos;entrée, prix de sortie, quantité, frais), sans coût de financement ni liquidation des positions à effet de levier, et sans
          conversion entre devises. Ils ne constituent ni un relevé de compte, ni un document fiscal, ni un conseil en
          investissement. Le trading de cryptomonnaies comporte un risque de perte en capital.
        </p>
      </section>
      <section>
        <h2>2. Compte</h2>
        <p>
          L&apos;accès au service demande une adresse e-mail vérifiée et un mot de passe. Vous êtes responsable de la
          confidentialité de vos identifiants. L&apos;acceptation des présentes conditions, avec leur version et la date,
          est enregistrée à la création du compte.
        </p>
      </section>
      <section>
        <h2>3. Offres et prix</h2>
        <p>
          Le service comporte une offre gratuite limitée et un abonnement payant : {legal.price}. Le paiement est traité
          par Stripe ; l&apos;éditeur ne conserve aucune donnée de carte bancaire.
        </p>
      </section>
      <section>
        <h2>4. Durée, renouvellement, résiliation</h2>
        <p>
          L&apos;abonnement se renouvelle automatiquement à chaque échéance. Vous pouvez le résilier à tout moment depuis
          votre espace. La suppression de votre compte résilie immédiatement l&apos;abonnement en cours.
        </p>
      </section>
      <section>
        <h2>5. Droit de rétractation</h2>
        <p>{legal.withdrawal}</p>
      </section>
      <section>
        <h2>6. Disponibilité et responsabilité</h2>
        <p>{legal.liability}</p>
      </section>
      <section>
        <h2>7. Vos données</h2>
        <p>
          Vous pouvez à tout moment télécharger vos données ou supprimer votre compte depuis la page « Mon compte ». Le
          détail figure dans la <Link href="/confidentialite" className={ui.link}>politique de confidentialité</Link>.
        </p>
      </section>
      <section>
        <h2>8. Litiges</h2>
        <p>Médiateur de la consommation : {legal.mediator}.</p>
        <p>{legal.governingLaw}</p>
      </section>
    </LegalPage>
  );
}
