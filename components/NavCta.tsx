"use client";

/** Bouton de l'en-tête : amène à la recherche et place le curseur dans le premier champ. */
export function NavCta({ label }: { label: string }) {
  return (
    <a
      className="nav-cta"
      href="#recherche"
      onClick={(event) => {
        const form = document.getElementById("recherche");
        const field = form?.querySelector<HTMLInputElement>("input");
        if (!form || !field) return; // Sans le formulaire, le lien d'ancre fait son travail.
        // Sans ceci, le saut vers l'ancre reprendrait le focus juste après.
        event.preventDefault();
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
        field.focus({ preventScroll: true });
      }}
    >
      {label}
    </a>
  );
}
