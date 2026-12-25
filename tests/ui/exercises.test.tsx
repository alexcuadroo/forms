import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { WorksheetExercise } from "../../shared/worksheet-contract.ts";
import { question } from "../../shared/forms.ts";
import type { Answer } from "../../src/models/forms";
import { answerText } from "../../src/features/worksheets/answerText";
import { ExerciseInput } from "../../src/features/worksheets/ExerciseInput";
import { crosswordLetters } from "../../src/features/worksheets/exercises/Crossword";
import { snapEnd } from "../../src/features/worksheets/exercises/WordSearch";

const latest: { value?: Answer } = {};
function open(exercise: WorksheetExercise, initial?: Answer) {
  latest.value = initial;
  function Host() {
    const [value, setValue] = useState(initial);
    return <ExerciseInput exercise={exercise} value={value} update={(next) => { latest.value = next; setValue(next); }} />;
  }
  render(<Host />);
}
const text = (exercise: WorksheetExercise, value: Answer) => answerText({ ...question(), type: "exercise", exercise }, value);

const crossword: WorksheetExercise = {
  kind: "crossword",
  grid: ["...", ".##", ".##"],
  clues: [
    { row: 0, col: 0, length: 3, number: 1, direction: "across", text: "Cuerpo celeste" },
    { row: 0, col: 0, length: 3, number: 1, direction: "down", text: "Condimento" },
  ],
};
const cell = (name: RegExp) => screen.getByRole<HTMLInputElement>("textbox", { name });

test("las tildes se escriben como la letra y la ñ se conserva", () => {
  expect(crosswordLetters("áéíóúü")).toBe("AEIOUU");
  expect(crosswordLetters("ñ")).toBe("Ñ");
  expect(crosswordLetters("Ñ")).toBe("Ñ");
  expect(crosswordLetters("3 ")).toBe("");
});

test("el crucigrama avanza, reemplaza, retrocede y cambia de dirección", () => {
  open(crossword);
  const first = cell(/Horizontal, letra 1 de 3/);
  fireEvent.focus(first);
  fireEvent.change(first, { target: { value: "ó" } });
  expect(latest.value).toEqual({ "0,0": "O" });
  expect(document.activeElement).toBe(cell(/Horizontal, letra 2 de 3/));
  fireEvent.change(first, { target: { value: "OS" } });
  expect(latest.value).toEqual({ "0,0": "S" });
  first.focus();
  fireEvent.keyDown(first, { key: " " });
  fireEvent.change(first, { target: { value: "SL" } });
  const below = cell(/Vertical, letra 2 de 3/);
  expect(document.activeElement).toBe(below);
  fireEvent.keyDown(below, { key: "Backspace" });
  expect(latest.value).toEqual({});
  expect(document.activeElement).toBe(first);
  expect(fireEvent.keyDown(first, { key: "Enter" })).toBe(false);
});

const soup: WorksheetExercise = { kind: "word_search", grid: ["SOLX", "XXXX", "RAMX"], words: ["SOL", "MAR"] };
const tap = (r: number, c: number) => fireEvent.click(screen.getByRole("button", { name: new RegExp(`fila ${r}, columna ${c}`) }));

test("la sopa solo acepta palabras de la lista y las tacha", () => {
  open(soup);
  tap(1, 1); tap(1, 4);
  expect(latest.value).toBeUndefined();
  expect(screen.getByRole("status").textContent).toContain("no hay ninguna palabra");
  tap(1, 1); tap(1, 3);
  expect(latest.value).toEqual(["0,0:0,2"]);
  expect(screen.getByText("(encontrada)")).toBeTruthy();
  tap(3, 1); tap(3, 3);
  expect(screen.getByRole("status").textContent).toContain("todas las palabras");
  tap(3, 1); tap(3, 3);
  expect(latest.value).toEqual(["0,0:0,2"]);
});

test("el arrastre se ajusta a la línea más cercana sin salir del tablero", () => {
  const grid = ["ABCD", "EFGH", "IJKL"];
  expect(snapEnd(grid, "0,0", "1,3")).toBe("0,3");
  expect(snapEnd(grid, "0,0", "2,3")).toBe("2,2");
  expect(snapEnd(grid, "2,1", "0,1")).toBe("0,1");
});

test("elegir una definición usada la mueve", () => {
  const option = (id: string) => ({ id, label: id });
  open({ kind: "match_columns", left: [option("uno"), option("dos")], right: [option("a"), option("b")] }, { uno: "a" });
  fireEvent.change(screen.getByLabelText("dos"), { target: { value: "a" } });
  expect(latest.value).toEqual({ dos: "a" });
});

test("quitar una palabra de la oración conserva el foco", () => {
  open({ kind: "sentence_order", tokens: [{ id: "a", label: "Hola" }, { id: "b", label: "mundo" }] }, ["a"]);
  fireEvent.click(screen.getByRole("button", { name: "Quitar Hola" }));
  expect(latest.value).toEqual([]);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hola" }));
});

test("la revisión muestra palabras en lugar de coordenadas", () => {
  expect(text(crossword, { "0,0": "S", "0,1": "O" })).toBe("1 Horizontal: SO_\n1 Vertical: S__");
  expect(text(soup, ["0,0:0,2", "1,0:1,1"])).toBe("SOL · XX (no está en la lista)");
});
