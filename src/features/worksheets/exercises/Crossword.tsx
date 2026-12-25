import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { WorksheetExercise } from "../../../../shared/worksheet-contract.ts";
import { clueCells } from "../../../../shared/worksheet-exercises.ts";
import { focusCell, moveCell } from "./moveCell";

type Exercise = Extract<WorksheetExercise, { kind: "crossword" }>;
type Clue = Exercise["clues"][number];
type Props = {
  exercise: Exercise;
  answers: Record<string, string>;
  update: (answers: Record<string, string>) => void;
  readOnly?: boolean;
};

const clueName = (clue: Clue) => `${clue.number} ${clue.direction === "across" ? "Horizontal" : "Vertical"}`;

/** Letras válidas: sin tildes ni diéresis, pero conservando la Ñ. */
export function crosswordLetters(value: string) {
  return value
    .normalize("NFD")
    .replace(/(?<![nN])\u0303|[\u0300-\u0302\u0304-\u036f]/g, "")
    .normalize("NFC")
    .toLocaleUpperCase("es")
    .replace(/[^A-ZÑ]/g, "");
}

export function Crossword({ exercise, answers, update, readOnly }: Props) {
  const { grid, clues } = exercise;
  const board = useRef<HTMLDivElement>(null);
  const [cell, setCell] = useState("");
  const [activeClue, setActiveClue] = useState(0);
  /** Ya tenía el foco antes de tocarla: el toque cambia de dirección. */
  const wasFocused = useRef(false);
  const clue = clues[activeClue];
  const cells = clues.map(clueCells);
  const activeCells = new Set(cells[activeClue]);
  const numbers = new Map(clues.map((item) => [`${item.row},${item.col}`, item.number]));
  const through = (key: string) => cells.flatMap((path, index) => (path.includes(key) ? [index] : []));
  const complete = (index: number) => cells[index].every((key) => answers[key]);

  function enter(key: string) {
    setCell(key);
    const options = through(key);
    if (options.length && !options.includes(activeClue)) setActiveClue(options[0]);
  }

  function goToClue(index: number) {
    const next = (index + clues.length) % clues.length;
    setActiveClue(next);
    focusCell(board.current, cells[next].find((key) => !answers[key]) ?? cells[next][0]);
  }

  function turn(key: string) {
    const options = through(key);
    const next = options[(options.indexOf(activeClue) + 1) % options.length];
    if (next !== undefined) setActiveClue(next);
  }

  /** Casillero anterior o siguiente dentro de la palabra activa. */
  const neighbor = (key: string, step: number) => cells[activeClue][cells[activeClue].indexOf(key) + step];

  function write(key: string, value: string) {
    const letters = crosswordLetters(value);
    const next = { ...answers };
    if (!letters) {
      if (value) return;
      delete next[key];
      update(next);
      return;
    }
    // Al escribir sobre una letra llegan las dos: queda la nueva.
    next[key] = [...letters].find((letter) => letter !== answers[key]) ?? letters[0];
    update(next);
    const following = neighbor(key, 1);
    if (following) focusCell(board.current, following);
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>, key: string) {
    if (event.key === "Enter") {
      // Enter no envía el paso: pasa a la definición siguiente.
      event.preventDefault();
      goToClue(activeClue + 1);
    } else if (event.key === " ") {
      event.preventDefault();
      turn(key);
    } else if (event.key === "Backspace" && !answers[key]) {
      const previous = neighbor(key, -1);
      if (!previous) return;
      event.preventDefault();
      const next = { ...answers };
      delete next[previous];
      update(next);
      focusCell(board.current, previous);
    } else if (event.key.startsWith("Arrow")) {
      const direction = event.key === "ArrowLeft" || event.key === "ArrowRight" ? "across" : "down";
      const turned = through(key).find((index) => clues[index].direction === direction);
      if (turned !== undefined) setActiveClue(turned);
      moveCell(event, board.current, key, grid);
    }
  }

  return (
    <div className="worksheet-exercise worksheet-crossword">
      {!readOnly && (
        <div className="crossword-clue">
          <button type="button" aria-label="Definición anterior" onClick={() => goToClue(activeClue - 1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <p aria-live="polite">
            <strong>{clueName(clue)}</strong>
            {clue.text} <span>({clue.length} letras)</span>
          </p>
          <button type="button" aria-label="Definición siguiente" onClick={() => goToClue(activeClue + 1)}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="worksheet-scroll">
        <div
          ref={board}
          className="worksheet-grid crossword"
          role="group"
          aria-label="Cuadrícula del crucigrama"
          style={{ "--crossword-columns": grid[0].length } as CSSProperties}
        >
          {grid.map((line, r) =>
            Array.from(line, (kind, c) => {
              const key = `${r},${c}`;
              if (kind === "#") return <span key={key} className="worksheet-block" aria-hidden="true" />;
              const position = through(key).map(
                (index) => `${clueName(clues[index])}, letra ${cells[index].indexOf(key) + 1} de ${cells[index].length}`,
              );
              return (
                <label
                  key={key}
                  className={!readOnly && activeCells.has(key) ? "is-active" : undefined}
                  data-current={cell === key}
                >
                  {numbers.has(key) && <span aria-hidden="true">{numbers.get(key)}</span>}
                  <input
                    data-cell={key}
                    type="text"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    enterKeyHint="next"
                    disabled={readOnly}
                    aria-label={position.join("; ") || `Fila ${r + 1}, columna ${c + 1}`}
                    value={answers[key] ?? ""}
                    onPointerDown={(event) => {
                      wasFocused.current = document.activeElement === event.currentTarget;
                    }}
                    onClick={() => {
                      if (wasFocused.current) turn(key);
                      wasFocused.current = false;
                    }}
                    onFocus={(event) => {
                      enter(key);
                      event.currentTarget.select();
                    }}
                    onKeyDown={(event) => keyDown(event, key)}
                    onChange={(event) => write(key, event.target.value)}
                  />
                </label>
              );
            }),
          )}
        </div>
      </div>
      <div className="worksheet-clues">
        {(["across", "down"] as const).map((direction) => {
          const group = clues.flatMap((item, index) => (item.direction === direction ? [{ item, index }] : []));
          if (!group.length) return null;
          return (
            <div role="group" key={direction} aria-label={direction === "across" ? "Horizontales" : "Verticales"}>
              <h2>{direction === "across" ? "Horizontales" : "Verticales"}</h2>
              <ul>
                {group.map(({ item, index }) => (
                  <li key={index}>
                    <button
                      type="button"
                      disabled={readOnly}
                      aria-current={!readOnly && index === activeClue}
                      onClick={() => goToClue(index)}
                    >
                      <strong>{item.number}</strong>
                      <span>{item.text}</span>
                      {complete(index) && <Check role="img" aria-label="Completa" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
