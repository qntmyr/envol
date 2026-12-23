import type { Metadata } from "next";
import { Caveat, Instrument_Sans } from "next/font/google";
import "./globals.css";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand" });

export const metadata: Metadata = {
  title: "Envol — d'où vaut-il mieux partir ?",
  description:
    "Envol compare 5 aéroports autour de vous avec 5 aéroports du pays où vous allez, et montre lesquels reviennent le moins cher en moyenne.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${sans.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
