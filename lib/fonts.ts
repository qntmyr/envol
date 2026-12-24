import { Caveat, Instrument_Sans } from "next/font/google";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand" });

/** Classes à poser sur <html> pour exposer les deux polices. */
export const fontClasses = `${sans.variable} ${hand.variable}`;
