import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Check, Maximize2, Minimize2, Undo2 } from "lucide-react";
import type { WorksheetExercise } from "../../../../shared/worksheet-contract.ts";
import { foundWords, segmentCells, segmentWords } from "../../../../shared/worksheet-exercises.ts";
import { moveCell } from "./moveCell";

type Props = {
  exercise: Extract<WorksheetExercise, { kind: "word_search" }>;
  selections: string[];
  update: (answer: string[]) => void;
  readOnly?: boolean;
};

/** Ajusta el final del arrastre a la fila, columna o diagonal más cercana. */
export function snapEnd(grid: string[], start: string, end: string) {
  const [r, c] = start.split(",").map(Number);
  const [er, ec] = end.split(",").map(Number);
  const step = Math.PI / 4;
  const angle = Math.round(Math.atan2(er - r, ec - c) / step) * step;
  const dr = Math.round(Math.sin(angle)),
    dc = Math.round(Math.cos(angle));
  let length = Math.max(Math.abs(er - r), Math.abs(ec - c));
  while (length && grid[r + dr * length]?.[c + dc * length] === undefined) length--;
  return `${r + dr * length},${c + dc * length}`;
}

export function WordSearch({ exercise, selections, update, readOnly }: Props) {
  const { grid, words } = exercise;
  const board = useRef<HTMLDivElement>(null);
  /** Un arrastre termina en un clic que no debe contar como otra elección. */
  const dragged = useRef(false);
  const [start, setStart] = useState("");
  const [drag, setDrag] = useState<{ from: string; to: string }>();
  const [focus, setFocus] = useState("0,0");
  const [message, setMessage] = useState("");
  const [enlarged, setEnlarged] = useState(false);
  const found = foundWords(exercise, selections);
  const selected = new Set(selections.flatMap((segment) => segmentCells(grid, segment)));
  const preview = new Set(drag ? segmentCells(grid, `${drag.from}:${drag.to}`) : start ? [start] : []);

  function choose(from: string, to: string) {
    setStart("");
    const segment = `${from}:${to}`;
    const existing = selections.find((item) => item === segment || item === `${to}:${from}`);
    if (existing) {
      update(selections.filter((item) => item !== existing));
      setMessage("Quitaste la palabra.");
      return;
    }
    if (!segmentCells(grid, segment).length) {
      setMessage("La palabra va en línea recta: fila, columna o diagonal.");
      return;
    }
    const matches = segmentWords(exercise, segment);
    const word = matches.find((item) => !found.has(item));
    if (!word) {
      setMessage(matches.length ? `Ya encontraste ${matches[0]}.` : "Ahí no hay ninguna palabra de la lista. Probá de nuevo.");
      return;
    }
    // Las selecciones viejas que no son palabras no deben ocupar un lugar.
    const valid = new Set(found.values());
    update([...selections.filter((item) => valid.has(item)), segment]);
    setMessage(found.size + 1 === words.length ? "¡Encontraste todas las palabras!" : `¡Encontraste ${word}!`);
  }

  function tap(cell: string) {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (start) choose(start, cell);
    else {
      setStart(cell);
      setMessage("Ahora tocá la última letra.");
    }
  }

  function cellAt(event: PointerEvent) {
    const element = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-cell]");
    return element && board.current?.contains(element) ? element.dataset.cell : undefined;
  }

  function dragStart(event: PointerEvent) {
    dragged.current = false;
    // Con el tablero ampliado el dedo desplaza; ahí se elige tocando.
    if (event.button || (enlarged && event.pointerType === "touch")) return;
    const from = cellAt(event);
    if (from) setDrag({ from, to: from });
  }

  function dragMove(event: PointerEvent) {
    const cell = drag && cellAt(event);
    if (!cell) return;
    const to = snapEnd(grid, drag.from, cell);
    if (to !== drag.to) setDrag({ ...drag, to });
  }

  function dragEnd() {
    if (!drag) return;
    setDrag(undefined);
    if (drag.from === drag.to) return;
    dragged.current = true;
    choose(drag.from, drag.to);
  }

  return (
    <div className="worksheet-exercise worksheet-word-search" data-enlarged={enlarged}>
      <ul className="worksheet-words" aria-label="Palabras a buscar">
        {words.map((word) => (
          <li key={word} className={found.has(word) ? "is-found" : undefined}>
            {found.has(word) && <Check aria-hidden="true" />}
            {word}
            {found.has(word) && <span className="visually-hidden"> (encontrada)</span>}
          </li>
        ))}
      </ul>
      {!readOnly && (
        <p className="answer-hint">
          {enlarged
            ? "Tocá la primera y la última letra de cada palabra."
            : "Deslizá sobre la palabra, o tocá la primera y la última letra."}
        </p>
      )}
      <div className="worksheet-scroll">
        <div
          className="worksheet-grid word-search-grid"
          ref={board}
          role="group"
          aria-label="Cuadrícula de la sopa"
          style={{ "--word-search-columns": grid[0].length } as CSSProperties}
          {...(!readOnly && {
            onPointerDown: dragStart,
            onPointerMove: dragMove,
            onPointerUp: dragEnd,
            onPointerCancel: () => setDrag(undefined),
            onPointerLeave: (event: PointerEvent) => event.pointerType === "mouse" && setDrag(undefined),
          })}
        >
          {grid.map((line, r) =>
            Array.from(line, (letter, c) => {
              const cell = `${r},${c}`;
              if (readOnly)
                return (
                  <span className="word-search-cell" key={cell}>
                    {letter}
                  </span>
                );
              return (
                <button
                  className="word-search-cell"
                  key={cell}
                  data-cell={cell}
                  data-preview={preview.has(cell)}
                  type="button"
                  tabIndex={focus === cell ? 0 : -1}
                  onFocus={() => setFocus(cell)}
                  aria-pressed={selected.has(cell) || start === cell}
                  aria-label={`${letter}, fila ${r + 1}, columna ${c + 1}`}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setStart("");
                    else moveCell(event, board.current, cell, grid);
                  }}
                  onClick={() => tap(cell)}
                >
                  {letter}
                </button>
              );
            }),
          )}
        </div>
      </div>
      {!readOnly && (
        <div className="worksheet-board-controls">
          <p className="worksheet-status" role="status">
            <strong>
              {found.size} de {words.length}
            </strong>{" "}
            {message}
          </p>
          <div className="worksheet-board-actions">
            <button
              type="button"
              disabled={!selections.length}
              onClick={() => {
                update(selections.slice(0, -1));
                setMessage("Quitaste la última palabra.");
              }}
            >
              <Undo2 aria-hidden="true" />
              Deshacer
            </button>
            <button type="button" aria-pressed={enlarged} onClick={() => setEnlarged(!enlarged)}>
              {enlarged ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
              {enlarged ? "Ajustar" : "Ampliar"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
