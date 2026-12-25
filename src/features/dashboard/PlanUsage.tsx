import { Gauge } from "lucide-react";
import { planOf } from "../../../shared/plans.ts";
import type { Dashboard } from "./types";

const number = (value: number) => value.toLocaleString("es-UY", { maximumFractionDigits: 1 });
const megabytes = (bytes: number) => `${number(bytes / 1e6)} MB`;

/** Consumo de la cuenta frente a los límites de su plan. */
export function PlanUsage({ data, className }: { data: Dashboard; className: string }) {
  const { name, limits } = planOf(data.user.plan);
  const items = [
    { label: "Almacenamiento", used: data.storage.used, limit: data.storage.quota, format: megabytes },
    { label: "Abiertos", used: data.usage.openForms, limit: limits.openForms, format: number },
    { label: "En total", used: data.usage.forms, limit: limits.forms, format: number },
  ];
  return (
    <footer className={className + " plan-usage"}>
      <Gauge aria-hidden="true" />
      <strong>Plan {name}</strong>
      <ul>
        {items.map(({ label, used, limit, format }) => (
          <li key={label} className={limit !== null && used >= limit ? "is-full" : undefined}>
            <span>{label}</span>
            {limit !== null && <progress aria-label={`${label}: uso del plan`} value={used} max={limit} />}
            <span>{format(used)} {limit === null ? "(sin límite)" : `de ${format(limit)}`}</span>
          </li>
        ))}
      </ul>
    </footer>
  );
}
