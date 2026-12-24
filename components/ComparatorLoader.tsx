"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/lib/i18n";
import { LocaleProvider } from "./LocaleContext";

// Le comparateur lit la date du jour et le brouillon enregistré dans le
// navigateur : il n'est rendu que côté client.
const Comparator = dynamic(() => import("./Comparator"), {
  ssr: false,
  loading: () => <div className="card search search-placeholder" aria-hidden />,
});

export function ComparatorLoader({ countries, locale }: { countries: string[]; locale: Locale }) {
  return (
    <LocaleProvider locale={locale}>
      <Comparator countries={countries} />
    </LocaleProvider>
  );
}
