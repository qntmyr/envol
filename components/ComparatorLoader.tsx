"use client";

import dynamic from "next/dynamic";

// Le comparateur lit la date du jour et le brouillon enregistré dans le
// navigateur : il n'est rendu que côté client.
const Comparator = dynamic(() => import("./Comparator"), {
  ssr: false,
  loading: () => <div className="card params params-placeholder" aria-hidden />,
});

export function ComparatorLoader({ countries }: { countries: string[] }) {
  return <Comparator countries={countries} />;
}
