import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontClasses } from "@/lib/fonts";
import { MESSAGES } from "@/lib/i18n";
import "../globals.css";

export const metadata: Metadata = {
  ...MESSAGES.fr.meta,
  alternates: { languages: { fr: "/", en: "/en" } },
};

export default function FrenchLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={fontClasses}>
      <body>{children}</body>
    </html>
  );
}
