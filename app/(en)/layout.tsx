import type { Metadata } from "next";
import type { ReactNode } from "react";
import { TravelpayoutsDrive } from "@/components/TravelpayoutsDrive";
import { fontClasses } from "@/lib/fonts";
import { MESSAGES } from "@/lib/i18n";
import "../globals.css";

export const metadata: Metadata = {
  ...MESSAGES.en.meta,
  alternates: { languages: { fr: "/", en: "/en" } },
};

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontClasses}>
      <head>
        <TravelpayoutsDrive />
      </head>
      <body>{children}</body>
    </html>
  );
}
