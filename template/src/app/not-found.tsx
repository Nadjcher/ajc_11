import Link from "next/link";
import { ui } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl">Page introuvable</h1>
      <Link href="/" className={ui.link}>Retour à l&apos;accueil</Link>
    </main>
  );
}
