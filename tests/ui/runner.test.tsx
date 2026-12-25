import { StrictMode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { blank, question, type Question } from "../../shared/forms.ts";
import { Runner } from "../../src/features/runner/Runner";
import { answersAfter, droppedFiles } from "../../src/features/runner/runnerState";

const first: Question = { ...question(), title: "Primera", required: true };
const second: Question = { ...question(), title: "Segunda" };
const draft = { ...blank(), title: "Ficha", questions: [first, second] };

function open(slug?: string) {
  render(<StrictMode><Runner draft={draft} slug={slug} version={1} requiresStudentName /></StrictMode>);
  fireEvent.change(screen.getByLabelText(/Nombre del estudiante/), { target: { value: "Ana" } });
  fireEvent.click(screen.getByRole("button", { name: /Empezar/ }));
}
const heading = () => screen.getByRole("heading", { level: 1 });
const next = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

test("el foco sigue al paso, a la revisión y a la edición desde la revisión", () => {
  open();
  expect(document.activeElement).toBe(heading());
  next(/Continuar/);
  expect(screen.getByText(/Respondé esta pregunta/)).toBeTruthy();
  fireEvent.change(screen.getByPlaceholderText("Escribí tu respuesta…"), { target: { value: "Hola" } });
  next(/Continuar/);
  next(/Revisar entrega/);
  expect(heading().textContent).toBe("Revisá el recorrido");
  expect(document.activeElement).toBe(heading());
  next(/Editar Segunda/);
  expect(document.activeElement).toBe(heading());
  next(/Volver a la revisión/);
  next(/Finalizar prueba/);
});

test("ocultar una rama descarta sus respuestas y archivos", () => {
  const pick: Question = { ...question(), type: "bool" };
  const file: Question = { ...question(), type: "file", rules: [{ source: pick.id, op: "es", value: "Verdadero" }] };
  const before = { [pick.id]: "Verdadero", [file.id]: "archivo" };
  const after = answersAfter([pick, file], before, pick.id, "Falso");
  expect(after).toEqual({ [pick.id]: "Falso" });
  expect(droppedFiles([pick, file], before, after)).toEqual(["archivo"]);
});

test("a la tercera salida cierra la ficha y entrega lo respondido", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) => Response.json({ ok: true }));
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(document, "hasFocus").mockReturnValue(false);
  open("abcd");
  fireEvent.change(screen.getByPlaceholderText("Escribí tu respuesta…"), { target: { value: "A medias" } });
  for (let i = 0; i < 3; i++) {
    fireEvent.blur(window);
    await act(() => vi.advanceTimersByTimeAsync(2600));
    if (i < 2) fireEvent.click(screen.getByText("Volver a la ficha"));
  }
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch.mock.calls[0][0]).toBe("/api/public/abcd/abandon");
  expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toMatchObject({ focusLosses: 3, studentName: "Ana", answers: { [first.id]: "A medias" } });
  expect(heading().textContent).toBe("La ficha se cerró");
});

test("si no hay conexión al enviar, explica el error y conserva las respuestas", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
  render(<Runner draft={{ ...draft, questions: [second] }} slug="abcd" version={1} />);
  const input = screen.getByPlaceholderText<HTMLInputElement>("Escribí tu respuesta…");
  fireEvent.change(input, { target: { value: "Mi respuesta" } });
  next(/Enviar respuesta/);
  await screen.findByText(/No pudimos conectarnos/);
  expect(input.value).toBe("Mi respuesta");
});
