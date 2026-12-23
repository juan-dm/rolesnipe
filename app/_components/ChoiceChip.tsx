// One choice as a pill: a real checkbox or radio button underneath, so the
// keyboard and screen readers get what they expect.
export function ChoiceChip({ type, name, checked, onChange, children, className = "rounded-full px-4" }: {
  type: "checkbox" | "radio";
  /** Radio buttons that belong together share a name. */
  name?: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className="relative">
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        className={`inline-flex min-h-11 cursor-pointer items-center justify-center border border-rule bg-background text-sm peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground ${className}`}
      >
        {children}
      </span>
    </label>
  );
}
