import { useRef, useState } from "react";
import { notifyError } from "../utils/errors";

/**
 * Ejecuta una operación a la vez. La ref bloquea un segundo clic incluso antes
 * del próximo render; `operation` describe lo que está en curso.
 */
export function useOperation<Name extends string = string>() {
  const lock = useRef(false);
  const [operation, setOperation] = useState<Name | "">("");
  async function run(
    name: Name,
    task: () => Promise<unknown>,
    onError: (error: unknown) => void = notifyError,
  ) {
    if (lock.current) return;
    lock.current = true;
    setOperation(name);
    try {
      await task();
    } catch (error) {
      onError(error);
    } finally {
      lock.current = false;
      setOperation("");
    }
  }
  return { operation, setOperation, busy: operation !== "", run };
}
