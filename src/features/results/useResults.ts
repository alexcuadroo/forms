import { useDeferredValue, useMemo, useState } from "react";
import { toast } from "sonner";
import { api } from "../../api/client";
import { useOperation } from "../../hooks/useOperation";
import { useResource } from "../../hooks/useResource";
import { answerText } from "../worksheets/answerText";
import type { ResultsData } from "./types";

export function useResults(id: string) {
  const base = `/admin/forms/${id}/results`;
  const { data, failed, reload, mutate } = useResource<ResultsData>(base);
  const { busy: deleting, run } = useOperation();
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState("");
  const [onlyFiles, setOnlyFiles] = useState(false);
  // Con muchos envíos, escribir no debe esperar a que se filtre la lista.
  const query = useDeferredValue(search).trim().toLocaleLowerCase("es");

  const files = useMemo(() => new Map(data?.files.map((file) => [file.id, file])), [data]);
  const versions = useMemo(() => new Map(data?.versions.map((item) => [item.version, item.body])), [data]);
  const rows = useMemo(() => data?.rows.filter((row) => {
    if (version && row.version !== Number(version)) return false;
    if (onlyFiles && !Object.values(row.answers).some((answer) => typeof answer === "string" && files.has(answer))) return false;
    if (!query || row.student_name?.toLocaleLowerCase("es").includes(query)) return true;
    return versions.get(row.version)?.questions.some((q) => {
      const answer = row.answers[q.id];
      const text = (typeof answer === "string" && files.get(answer)?.name) || answerText(q, answer);
      return text.toLocaleLowerCase("es").includes(query);
    });
  }) ?? [], [data, files, onlyFiles, query, version, versions]);

  return {
    data, failed, reload, deleting, search, setSearch, version, setVersion, onlyFiles, setOnlyFiles, files, versions, rows,
    deleteResponse: (response: string) =>
      run("delete", async () => {
        await api(`${base}/${response}`, "DELETE");
        mutate((value) => ({ ...value, rows: value.rows.filter((row) => row.id !== response) }));
        toast.success("Envío eliminado.");
      }),
  };
}
