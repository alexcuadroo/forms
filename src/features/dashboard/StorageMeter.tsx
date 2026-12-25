import { Database } from "lucide-react";
import type { Dashboard } from "./types";

export function StorageMeter({ storage, className }: { storage: Dashboard["storage"]; className: string }) {
  const megabytes = (bytes: number) => (bytes / 1e6).toLocaleString("es-UY", { maximumFractionDigits: 1 });
  return (
    <footer className={className}>
      <Database aria-hidden="true" />
      <strong>Almacenamiento</strong>
      <progress aria-label="Almacenamiento utilizado" value={storage.used} max={storage.quota} />
      <span>{megabytes(storage.used)} MB de {megabytes(storage.quota)} MB</span>
    </footer>
  );
}
