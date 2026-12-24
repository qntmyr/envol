import { ComparatorLoader } from "@/components/ComparatorLoader";
import { NavCta } from "@/components/NavCta";
import { listCountries } from "@/lib/airports";
import { HOME_PATH, LOCALES, MESSAGES, type Locale } from "@/lib/i18n";

export function HomePage({ locale }: { locale: Locale }) {
  const t = MESSAGES[locale];
  const countries = listCountries().map((country) => country.code);

  return (
    <div className="app">
      <a className="skip-link" href="#contenu">
        {t.nav.skip}
      </a>
      <header className="topbar">
        <nav className="nav" aria-label={t.nav.main}>
          <span className="brand">envol</span>
          <div className="nav-end">
            <ul className="lang" aria-label={t.nav.language}>
              {LOCALES.map((code) => (
                <li key={code}>
                  {/* Lien classique : chaque langue a sa propre page et son propre <html lang>. */}
                  <a href={HOME_PATH[code]} hrefLang={code} lang={code} aria-current={code === locale ? "true" : undefined}>
                    {code.toUpperCase()}
                  </a>
                </li>
              ))}
            </ul>
            <NavCta label={t.nav.cta} />
          </div>
        </nav>
      </header>

      <main className="page" id="contenu">
        <div className="hero">
          <h1>{t.hero.title}</h1>
          <p className="hero-lead">{t.hero.lead}</p>
          <p className="hand hero-note">{t.hero.note}</p>
        </div>
        <ComparatorLoader countries={countries} locale={locale} />
      </main>

      <footer className="footer">
        <p>{t.footer}</p>
      </footer>
    </div>
  );
}
