import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Envol — le meilleur aéroport pour partir",
  description:
    "Comparez jusqu'à 5 aéroports de départ près de chez vous et 5 aéroports d'arrivée dans un pays, classés par prix moyen.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={geist.variable}>
      <body>{children}</body>
    </html>
  );
}
