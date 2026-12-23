import { Plane } from "lucide-react";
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
        <div className="topbar-inner">
          <Plane size={18} aria-hidden />
          <span className="brand">Envol</span>
        </div>
      </header>

      <main className="page" id="contenu">
        <div className="page-head">
          <h1>Trouvez le meilleur aéroport pour partir</h1>
          <p>
            Envol compare jusqu&apos;à 5 aéroports de départ autour de vous et 5 aéroports d&apos;arrivée
            dans le pays choisi, puis les classe par prix moyen.
          </p>
        </div>
        <ComparatorLoader countries={countries} />
      </main>

      <footer className="footer">
        <p>
          Aéroports et liaisons : airline-route-data. Villes : GeoNames. Les prix sont indicatifs et à
          confirmer au moment de réserver.
        </p>
      </footer>
    </div>
  );
}
