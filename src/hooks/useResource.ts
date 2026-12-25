import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { api, ApiError } from "../api/client";
import { notifyError } from "../utils/errors";

type Entry<T> = { data?: T; failed: boolean; status?: number };

const empty: Entry<never> = { failed: false };
const entries = new Map<string, Entry<unknown>>();
const listeners = new Set<() => void>();
const users = new Map<string, number>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function write(path: string, entry: Entry<unknown>) {
  entries.set(path, entry);
  for (const listener of listeners) listener();
}

/**
 * Registra un uso de la ruta. Al liberar el último se olvidan los datos, pero
 * recién en la próxima microtarea: React puede repetir un efecto sin desmontar.
 */
function retain(path: string) {
  users.set(path, (users.get(path) ?? 0) + 1);
  return () => {
    users.set(path, (users.get(path) ?? 1) - 1);
    queueMicrotask(() => {
      if (users.get(path)) return;
      users.delete(path);
      entries.delete(path);
    });
  };
}

type Options = {
  /** Estados HTTP esperados que la pantalla ya explica, sin aviso. */
  silentStatus?: number | number[];
  /** Conserva los datos al desmontar y los muestra mientras revalida. */
  cache?: boolean;
};

/**
 * Lee un recurso de la API. Los datos se guardan por ruta, así que una ruta
 * nunca muestra los de otra; al recargar se conservan hasta tener los nuevos.
 */
export function useResource<T>(path: string, { silentStatus, cache = false }: Options = {}) {
  const [revision, setRevision] = useState(0);
  const entry = useSyncExternalStore(
    subscribe,
    () => (entries.get(path) as Entry<T> | undefined) ?? empty,
  );

  const announce = useEffectEvent((error: unknown, status?: number) => {
    if (![silentStatus].flat().includes(status) || status === undefined) notifyError(error);
  });

  useEffect(() => {
    const controller = new AbortController();
    api<T>(path, "GET", undefined, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) write(path, { data, failed: false });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        const status = error instanceof ApiError ? error.status : undefined;
        write(path, { data: entries.get(path)?.data, failed: true, status });
        announce(error, status);
      },
    );
    return () => controller.abort();
  }, [path, revision]);

  useEffect(() => (cache ? undefined : retain(path)), [path, cache]);

  return {
    data: entry.data,
    failed: entry.failed,
    status: entry.status,
    reload() {
      write(path, { data: entries.get(path)?.data, failed: false });
      setRevision((value) => value + 1);
    },
    /** Aplica en pantalla un cambio que la API ya confirmó o está por confirmar. */
    mutate(change: (data: T) => T) {
      const current = entries.get(path) as Entry<T> | undefined;
      if (current?.data !== undefined) write(path, { ...current, data: change(current.data) });
    },
  };
}
