import { Search } from "lucide-react";

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <search>
      <label className="search">
        <Search aria-hidden="true" />
        <input
          placeholder={label}
          type="search"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </search>
  );
}
