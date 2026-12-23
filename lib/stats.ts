/**
 * Moyennes par ligne (départs) et par colonne (arrivées) d'une grille de prix
 * qui peut avoir des trous.
 *
 * Avec une grille complète, ce sont les moyennes simples. Avec des trous, une
 * moyenne simple serait injuste : un départ sans prix vers l'arrivée la plus
 * chère paraîtrait artificiellement bon marché. On ajuste donc un modèle
 * additif prix ≈ base + effet départ + effet arrivée sur les cases connues, et
 * on lit la moyenne de chaque aéroport comme s'il avait un prix partout.
 */
export type GridStats = {
  rowAverages: (number | null)[];
  colAverages: (number | null)[];
  rowCounts: number[];
  colCounts: number[];
  filled: number;
  total: number;
  /** Vrai si au moins une case manque : les moyennes sont alors ajustées. */
  adjusted: boolean;
  min: number | null;
  max: number | null;
  best: { row: number; col: number; price: number } | null;
};

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

export function computeGridStats(grid: (number | null)[][]): GridStats {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const rowCounts = grid.map((row) => row.filter((v) => v !== null).length);
  const colCounts = Array.from({ length: cols }, (_, j) => grid.filter((row) => row[j] !== null).length);
  const known = grid.flat().filter((v): v is number => v !== null);
  const filled = known.length;
  const total = rows * cols;

  let best: GridStats["best"] = null;
  grid.forEach((row, i) =>
    row.forEach((price, j) => {
      if (price !== null && (best === null || price < best.price)) best = { row: i, col: j, price };
    }),
  );

  if (filled === 0) {
    return {
      rowAverages: Array(rows).fill(null),
      colAverages: Array(cols).fill(null),
      rowCounts,
      colCounts,
      filled,
      total,
      adjusted: false,
      min: null,
      max: null,
      best,
    };
  }

  const base = mean(known);
  const rowEffect = Array<number>(rows).fill(0);
  const colEffect = Array<number>(cols).fill(0);
  // Moindres carrés alternés ; converge en une passe quand la grille est complète.
  for (let iteration = 0; iteration < 100; iteration++) {
    for (let i = 0; i < rows; i++) {
      const residuals = grid[i].flatMap((v, j) => (v === null ? [] : [v - base - colEffect[j]]));
      if (residuals.length > 0) rowEffect[i] = mean(residuals);
    }
    for (let j = 0; j < cols; j++) {
      const residuals = grid.flatMap((row, i) => (row[j] === null ? [] : [row[j]! - base - rowEffect[i]]));
      if (residuals.length > 0) colEffect[j] = mean(residuals);
    }
  }

  const activeRows = rowEffect.filter((_, i) => rowCounts[i] > 0);
  const activeCols = colEffect.filter((_, j) => colCounts[j] > 0);
  const meanRowEffect = mean(activeRows);
  const meanColEffect = mean(activeCols);

  return {
    rowAverages: rowEffect.map((effect, i) => (rowCounts[i] > 0 ? base + effect + meanColEffect : null)),
    colAverages: colEffect.map((effect, j) => (colCounts[j] > 0 ? base + effect + meanRowEffect : null)),
    rowCounts,
    colCounts,
    filled,
    total,
    adjusted: filled < total,
    min: Math.min(...known),
    max: Math.max(...known),
    best,
  };
}

/** Indice de la plus petite valeur non nulle, ou -1. */
export function indexOfMin(values: (number | null)[]): number {
  let index = -1;
  values.forEach((v, i) => {
    if (v !== null && (index === -1 || v < values[index]!)) index = i;
  });
  return index;
}
