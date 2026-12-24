# Envol — le meilleur aéroport pour partir

Vous indiquez d'où vous partez et le pays où vous allez. Le site teste jusqu'à
5 aéroports de départ autour de vous × 5 aéroports d'arrivée dans ce pays, puis
affiche :

- le **meilleur aéroport de départ en moyenne** (sur toutes les arrivées) ;
- le **meilleur aéroport d'arrivée en moyenne** (sur tous les départs) ;
- la combinaison la moins chère, le classement des aéroports, la grille complète
  des prix et la liste triée.

Les prix arrivent un par un : la grille se remplit au fil de la recherche.

Un filtre « Escales » limite les vols comparés : sans escale, 1 ou moins, ou
tout. Le site existe en français (`/`) et en anglais (`/en`) ; tous les textes
sont dans `lib/i18n.ts`.

Le style (papier quadrillé, aplats de couleur, annotations manuscrites) et ses
règles sont décrits dans `.ux-profile.md`.

## Lancer le site

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Puis ouvrez http://localhost:3000.

## Prix réels

Sans clé, les montants sont **simulés** (un bandeau le rappelle). Pour des prix
réels, renseignez `TRAVELPAYOUTS_TOKEN` dans `.env.local` (voir `.env.example`).

L'API de données Travelpayouts renvoie le prix le plus bas vu par les
utilisateurs d'Aviasales sur les dernières 48 h pour chaque liaison et chaque
mois. Ce sont des prix observés, pas une recherche en direct : une liaison peu
recherchée peut n'avoir aucun prix, et le tarif est à confirmer à la réservation.

Pour brancher un autre fournisseur, implémentez `PriceProvider`
(`lib/providers/types.ts`) et renvoyez-le depuis `lib/providers/index.ts`.

## Comment sont choisis les aéroports

- **Départs** : les 5 aéroports les mieux desservis dans le rayon choisi autour
  de votre position (300 km par défaut), avec un avantage aux plus proches. Si
  le rayon est vide, les plus proches.
- **Arrivées** : les 5 aéroports les mieux desservis du pays, moins s'il en a
  moins (les pistes très secondaires sont écartées).

Ces listes sont affichées sous la barre de recherche et se modifient : on
retire un aéroport d'un clic, on en ajoute un par son code ou sa ville, dans la
limite de 5 de chaque côté. « Rétablir la sélection automatique » annule les
modifications.

## Comment sont calculées les moyennes

Grille complète : moyenne simple de la ligne (départ) ou de la colonne
(arrivée). S'il manque des prix, une moyenne simple serait injuste — un départ
sans prix vers l'arrivée la plus chère paraîtrait bon marché. Les moyennes sont
alors ajustées par un modèle additif (prix ≈ base + effet départ + effet
arrivée), voir `lib/stats.ts`.

## Données

- Aéroports et liaisons : [airline-route-data](https://github.com/Jonty/airline-route-data)
- Villes : [GeoNames](https://www.geonames.org/) via `all-the-cities`

Pour les régénérer : `node scripts/build-data.mjs`.
