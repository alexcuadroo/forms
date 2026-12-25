import { useDeferredValue, useMemo, useState } from "react";
import { toast } from "sonner";
import { api } from "../../api/client";
import { useOperation } from "../../hooks/useOperation";
import { useResource } from "../../hooks/useResource";
import { searchable } from "../../utils/searchable";
import { answerText } from "../worksheets/answerText";
import { filterRows, noResultFilters, type ResultFilters } from "./resultFilters";
import type { ResultsData } from "./types";

export function useResults(id: string) {
  const base = `/admin/forms/${id}/results`;
  const { data, failed, reload, mutate } = useResource<ResultsData>(base);
  const { busy: deleting, run } = useOperation();
  const [filters, setFilters] = useState(noResultFilters);
  // Con muchos envíos, escribir no debe esperar a que se filtre la lista.
  const applied = useDeferredValue(filters);

  const files = useMemo(() => new Map(data?.files.map((file) => [file.id, file])), [data]);
  const versions = useMemo(() => new Map(data?.versions.map((item) => [item.version, item.body])), [data]);
  /** Texto buscable de cada envío; no cambia al escribir. */
  const texts = useMemo(() => new Map(data?.rows.map((row) => [
    row.id,
    searchable([
      row.student_name ?? "",
      ...(versions.get(row.version)?.questions ?? []).map((q) => {
        const answer = row.answers[q.id];
        return (typeof answer === "string" && files.get(answer)?.name) || answerText(q, answer);
      }),
    ].join("\n")),
  ])), [data, files, versions]);
  const rows = useMemo(
    () => (data ? filterRows(data, applied, texts) : []),
    [data, applied, texts],
  );

  return {
    data, failed, reload, deleting, files, versions, rows, filters,
    change: (patch: Partial<ResultFilters>) => setFilters((value) => ({ ...value, ...patch })),
    clear: () => setFilters((value) => ({ ...noResultFilters, sort: value.sort })),
    deleteResponse: (response: string) =>
      run("delete", async () => {
        await api(`${base}/${response}`, "DELETE");
        mutate((value) => ({ ...value, rows: value.rows.filter((row) => row.id !== response) }));
        toast.success("Envío eliminado.");
      }),
  };
}
