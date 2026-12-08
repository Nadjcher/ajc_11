"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/auth/client";
import { ui } from "./ui";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" disabled={pending} className={ui.secondary}
        onClick={async () => {
          setPending(true);
          setFailed(false);
          const result = await authClient.signOut().catch(() => ({ error: true }));
          if (result.error) {
            // Ne pas laisser croire à une déconnexion qui n'a pas eu lieu.
            setFailed(true);
            setPending(false);
            return;
          }
          router.push("/");
          router.refresh();
        }}>
        Se déconnecter
      </button>
      {failed && <p role="alert" className={ui.error}>La déconnexion a échoué. Réessayez.</p>}
    </div>
  );
}
