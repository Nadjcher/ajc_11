import type { Metadata } from "next";
import { APP_NAME, legal } from "@/legal/config";
import { LegalPage } from "@/legal/LegalPage";

export const metadata: Metadata = { title: `Mentions légales — ${APP_NAME}` };

export default function Page() {
  return (
    <LegalPage title="Mentions légales">
      <section>
        <h2>Éditeur</h2>
        <ul>
          <li>{legal.editor}</li>
          <li>Siège : {legal.address}</li>
          <li>Immatriculation : {legal.registration}</li>
          <li>TVA : {legal.vat}</li>
          <li>Directeur de la publication : {legal.publicationDirector}</li>
          <li>Contact : {legal.contactEmail}</li>
        </ul>
      </section>
      <section>
        <h2>Hébergement</h2>
        <ul>
          <li>Application : {legal.host}</li>
          <li>Base de données : {legal.databaseHost}</li>
        </ul>
      </section>
    </LegalPage>
  );
}
