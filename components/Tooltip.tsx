import type { ReactNode } from "react";

/** Infobulle affichée au survol et au focus clavier du contrôle qu'elle entoure. */
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="tooltip-wrap">
      {children}
      <span className="tooltip" role="tooltip">
        {label}
      </span>
    </span>
  );
}
