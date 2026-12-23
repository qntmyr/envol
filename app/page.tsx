import { ComparatorLoader } from "@/components/ComparatorLoader";
import { listCountries } from "@/lib/airports";

export default function Home() {
  const countries = listCountries().map((country) => country.code);

  return (
    <div className="app">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="topbar">
        <nav className="nav" aria-label="Navigation principale">
          <span className="brand">envol</span>
          <a href="#methode">Comment ça marche</a>
        </nav>
      </header>

      <main className="page" id="contenu">
        <div className="hero">
          <h1>D&apos;où vaut-il mieux partir&nbsp;?</h1>
          <p className="hero-lead">
            Envol compare 5 aéroports autour de vous avec 5 aéroports du pays où vous allez, puis montre
            lesquels reviennent le moins cher en moyenne.
          </p>
          <p className="hand hero-note">25 liaisons testées d&apos;un coup</p>
        </div>

        <ComparatorLoader countries={countries} />

        <section className="method" id="methode">
          <h2>Comment ça marche</h2>
          <div className="method-grid">
            <div>
              <h3>Les aéroports</h3>
              <p>
                Au départ, les aéroports les mieux desservis autour de vous, avec un avantage aux plus
                proches. À l&apos;arrivée, les principaux aéroports du pays. Vous pouvez en retirer et en
                ajouter, jusqu&apos;à 5 de chaque côté.
              </p>
            </div>
            <div>
              <h3>Les prix</h3>
              <p>
                Pour chaque liaison, le prix le plus bas relevé sur le mois choisi. Ce sont des prix
                observés récemment, à confirmer au moment de réserver.
              </p>
            </div>
            <div>
              <h3>Les moyennes</h3>
              <p>
                Un aéroport est jugé sur l&apos;ensemble de ses liaisons. Quand il manque des prix, les
                moyennes sont corrigées pour rester comparables d&apos;un aéroport à l&apos;autre.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>Aéroports et liaisons : airline-route-data. Villes : GeoNames.</p>
      </footer>
    </div>
  );
}
