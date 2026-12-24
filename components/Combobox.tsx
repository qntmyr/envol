"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";

type Props<T> = {
  label: string;
  placeholder?: string;
  text: string;
  onTextChange: (text: string) => void;
  options: T[];
  onSelect: (option: T) => void;
  getKey: (option: T) => string;
  renderOption: (option: T) => ReactNode;
  error?: string | null;
  /** `toSubmit` : le champ est quitté pour le bouton d'envoi, qui validera lui-même. */
  onBlur?: (toSubmit: boolean) => void;
  /** « cell » : cellule de la barre de recherche. « field » : champ classique avec libellé au-dessus. */
  variant?: "cell" | "field";
  /** Contrôle affiché à droite du champ (ex. bouton de géolocalisation). */
  trailing?: ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
};

export function Combobox<T>({
  label,
  placeholder,
  text,
  onTextChange,
  options,
  onSelect,
  getKey,
  renderOption,
  error,
  onBlur,
  variant = "cell",
  trailing,
  inputRef,
}: Props<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const expanded = open && options.length > 0;
  const activeIndex = Math.min(active, options.length - 1);

  const select = (option: T) => {
    onSelect(option);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!expanded) {
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (activeIndex + step + options.length) % options.length;
      setActive(nextIndex);
      document.getElementById(`${id}-option-${nextIndex}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && expanded) {
      event.preventDefault();
      select(options[activeIndex]);
    } else if (event.key === "Escape" && expanded) {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className={variant === "cell" ? "cell combo" : "field combo"} data-invalid={error ? true : undefined}>
      <div className={variant === "cell" ? "cell-main" : "field-main"}>
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          ref={inputRef}
          className={variant === "cell" ? "cell-input" : "input"}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={text}
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={expanded ? `${id}-option-${activeIndex}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            onTextChange(event.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={(event) => {
            event.target.select();
            setOpen(true);
          }}
          onBlur={(event) => {
            setOpen(false);
            const next = event.relatedTarget;
            onBlur?.(next instanceof HTMLButtonElement && next.type === "submit");
          }}
          onKeyDown={onKeyDown}
        />
        {error && (
          <p className="field-error" id={`${id}-error`}>
            {error}
          </p>
        )}
      </div>
      {trailing}
      {/* Toujours présente dans la page pour pouvoir s'estomper à la fermeture. */}
      <ul
        className="combo-list"
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        data-open={expanded}
      >
        {options.map((option, index) => (
          <li
            key={getKey(option)}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            className="combo-option"
            // Empêche le champ de perdre le focus avant le clic.
            onPointerDown={(event) => event.preventDefault()}
            onPointerMove={() => setActive(index)}
            onClick={() => select(option)}
          >
            {renderOption(option)}
          </li>
        ))}
      </ul>
    </div>
  );
}
