import type { Metadata } from "next";
import { APP_NAME, legal } from "@/legal/config";
import { LegalPage } from "@/legal/LegalPage";

export const metadata: Metadata = { title: `Politique de confidentialité — ${APP_NAME}` };

export default function Page() {
  return (
    <LegalPage title="Politique de confidentialité">
      <section>
        <h2>Responsable du traitement</h2>
        <p>{legal.editor}, {legal.address}. Contact : {legal.contactEmail}.</p>
      </section>
      <section>
        <h2>Données traitées et finalités</h2>
        <ul>
          <li>Nom, adresse e-mail et mot de passe (stocké haché) : créer votre compte et vous y connecter.</li>
          <li>
            Les factures que vous saisissez (nom du client, numéro, montant, dates d&apos;émission, d&apos;échéance et de paiement) :
            suivre vos encaissements et composer vos textes de relance. Elles ne sont visibles que de vous.
          </li>
          <li>
            Le nom de vos clients est une donnée que vous nous confiez au sujet de tiers : il ne sert qu&apos;à l&apos;affichage de vos
            factures et de vos textes de relance, n&apos;est communiqué à personne et disparaît avec la facture ou avec votre compte.
          </li>
          <li>Sessions, adresse IP, navigateur, compteurs de tentatives : sécurité du compte et limitation des abus.</li>
          <li>État de l&apos;abonnement et identifiant client chez Stripe : gérer votre abonnement.</li>
          <li>Version des conditions acceptées et date d&apos;acceptation : preuve de votre accord.</li>
        </ul>
      </section>
      <section>
        <h2>Destinataires</h2>
        <ul>
          <li>
            Stripe, pour le paiement. Aucune donnée de carte bancaire n&apos;est conservée par l&apos;éditeur. Stripe conserve
            de son côté votre adresse e-mail, votre moyen de paiement et vos factures, y compris après la suppression de
            votre compte, pour la durée qu&apos;imposent ses obligations légales et celles de l&apos;éditeur.
          </li>
          <li>Resend, pour l&apos;envoi des e-mails de compte.</li>
          <li>Hébergement : {legal.host} ; base de données : {legal.databaseHost}.</li>
        </ul>
        <p>{legal.dataTransfers}</p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>
          Un seul cookie est déposé, nécessaire à la connexion. Il n&apos;y a ni cookie publicitaire ni mesure
          d&apos;audience : aucun bandeau de consentement n&apos;est donc affiché.
        </p>
      </section>
      <section>
        <h2>Durée de conservation</h2>
        <p>
          Vos données sont conservées tant que votre compte existe. La suppression du compte résilie votre abonnement
          et efface aussitôt de la base du service votre compte, vos contenus, vos sessions et l&apos;état de votre abonnement.
          Les données détenues par Stripe (voir « Destinataires ») ne sont pas effacées par cette opération. {legal.retention}
        </p>
      </section>
      <section>
        <h2>Vos droits</h2>
        <p>
          Depuis la page « Mon compte », vous pouvez télécharger toutes vos données dans un format réutilisable et
          supprimer votre compte. Pour toute autre demande (rectification, opposition, limitation), écrivez à{" "}
          {legal.contactEmail}. Vous pouvez adresser une réclamation à la CNIL.
        </p>
      </section>
    </LegalPage>
  );
}
