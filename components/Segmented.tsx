"use client";

import { useId, type CSSProperties } from "react";

type Props<T extends string> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

/** Choix unique entre quelques options ; la pastille noire glisse sous celle qui est choisie. */
export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  const id = useId();
  const index = options.findIndex((option) => option.value === value);

  return (
    <div className="option" role="radiogroup" aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className="option-label">
        {label}
      </span>
      <div className="segmented" style={{ "--count": options.length, "--index": index } as CSSProperties}>
        {options.map((option) => (
          <label key={option.value} className="segment">
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
