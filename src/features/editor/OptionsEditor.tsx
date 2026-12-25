import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Plus, X } from "lucide-react";

type Props = { options: string[]; change: (options: string[]) => void };

export function OptionsEditor({ options, change }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const rows = options.length ? options : [""];
  const repeated = (option: string, index: number) =>
    Boolean(option.trim()) && rows.findIndex((other) => other.trim() === option.trim()) !== index;

  /** Aplica el cambio y deja el foco en la opción indicada. */
  function apply(next: string[], focus: number) {
    flushSync(() => change(next));
    list.current?.querySelectorAll("input")[Math.max(0, focus)]?.focus();
  }
  const insert = (index: number, added: string[]) =>
    apply([...rows.slice(0, index), ...added, ...rows.slice(index)], index + added.length - 1);
  const remove = (index: number, focus: number) => apply(rows.filter((_, i) => i !== index), focus);

  function keyDown(event: KeyboardEvent, index: number) {
    if (event.key === "Enter") {
      event.preventDefault();
      insert(index + 1, [""]);
    } else if (event.key === "Backspace" && !rows[index] && rows.length > 1) {
      event.preventDefault();
      remove(index, index - 1);
    }
  }

  /** Pegar una lista crea una opción por línea. */
  function paste(event: ClipboardEvent, index: number) {
    const lines = event.clipboardData.getData("text").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2) return;
    event.preventDefault();
    const kept = rows[index].trim() ? [rows[index]] : [];
    apply([...rows.slice(0, index), ...kept, ...lines, ...rows.slice(index + 1)], index + kept.length + lines.length - 1);
  }

  return (
    <div className="options-editor" role="group" aria-label="Opciones">
      <span aria-hidden="true">Opciones</span>
      <ul ref={list}>
        {rows.map((option, index) => (
          <li key={index}>
            <input
              value={option}
              maxLength={250}
              aria-label={`Opción ${index + 1}`}
              aria-invalid={repeated(option, index)}
              placeholder={`Opción ${index + 1}`}
              onChange={(event) => change(rows.map((other, i) => (i === index ? event.target.value : other)))}
              onKeyDown={(event) => keyDown(event, index)}
              onPaste={(event) => paste(event, index)}
            />
            <button
              type="button"
              aria-label={`Quitar opción ${index + 1}`}
              title="Quitar opción"
              disabled={rows.length === 1}
              onClick={() => remove(index, Math.min(index, rows.length - 2))}
            >
              <X />
            </button>
            {repeated(option, index) && <small role="alert">Esta opción está repetida.</small>}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => insert(rows.length, [""])}>
        <Plus />
        Añadir opción
      </button>
      <p className="field-hint">Enter agrega otra. También podés pegar una lista, una opción por línea.</p>
    </div>
  );
}
