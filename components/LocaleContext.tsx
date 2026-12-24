"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { createFormat, MESSAGES, type Format, type Locale, type Messages } from "@/lib/i18n";

type LocaleValue = { locale: Locale; t: Messages; f: Format };

const LocaleContext = createContext<LocaleValue | null>(null);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, t: MESSAGES[locale], f: createFormat(locale) }), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Textes (`t`) et mise en forme (`f`) dans la langue de la page. */
export function useLocale(): LocaleValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale doit être utilisé sous LocaleProvider");
  return value;
}
