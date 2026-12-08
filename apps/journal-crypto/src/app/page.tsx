import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/auth/session";
import { ui } from "@/components/ui";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold">Journal Crypto</h1>
      <p className="text-stone-700">Notez chaque trade en trente secondes et voyez, chiffres à l&apos;appui, ce qui vous fait gagner et ce qui vous fait perdre.</p>
      {/* La session se lit à la requête : elle arrive derrière la frontière, le reste est statique. */}
      <Suspense fallback={<Actions signedIn={false} />}>
        <SessionActions />
      </Suspense>
    </main>
  );
}

async function SessionActions() {
  return <Actions signedIn={Boolean(await getSession())} />;
}

function Actions({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return <Link href="/app" className={`${ui.primary} self-start`}>Ouvrir mon espace</Link>;
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/inscription" className={ui.primary}>Créer un compte</Link>
      <Link href="/connexion" className={ui.secondary}>Se connecter</Link>
    </div>
  );
}
