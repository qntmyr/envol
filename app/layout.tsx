import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Envol — le meilleur aéroport pour partir",
  description:
    "Comparez jusqu'à 5 aéroports de départ près de chez vous et 5 aéroports d'arrivée dans un pays, classés par prix moyen.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
