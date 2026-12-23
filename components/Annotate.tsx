"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { annotate } from "rough-notation";

type Props = {
  type: "underline" | "circle" | "box";
  /** Variable CSS de la couleur du trait, par exemple "--lime". */
  colorVar: string;
  strokeWidth?: number;
  padding?: number;
  children: ReactNode;
};

/** Trait tracé à la main (soulignement, cercle) autour de son contenu. */
export function Annotate({ type, colorVar, strokeWidth = 2, padding = 2, children }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const color = getComputedStyle(element).getPropertyValue(colorVar).trim() || "currentColor";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const annotation = annotate(element, {
      type,
      color,
      strokeWidth,
      padding,
      iterations: 1,
      multiline: true,
      animate: !reduceMotion,
      animationDuration: 300,
    });
    annotation.show();
    return () => annotation.remove();
  }, [type, colorVar, strokeWidth, padding]);

  return (
    <span ref={ref} className="annotated">
      {children}
    </span>
  );
}
