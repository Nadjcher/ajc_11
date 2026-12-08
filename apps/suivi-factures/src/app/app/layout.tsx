import type { Metadata } from "next";

/** L'espace personnel n'a rien à faire dans un moteur de recherche. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return children;
}
