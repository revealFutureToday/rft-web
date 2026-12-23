export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  title?: string;
}

/** Pill switch used for chart toggles (95% Band, Log Y, Compare All). */
export function Toggle({ checked, onChange, label, disabled = false, title }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      title={title}
      className={`rft-toggle${checked ? " is-on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="rft-toggle-track" aria-hidden="true">
        <span className="rft-toggle-thumb" />
      </span>
      {label}
    </button>
  );
}
