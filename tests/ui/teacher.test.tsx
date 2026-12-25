import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { FormRecord, ResultsData } from "../../shared/api.ts";
import { blank, question } from "../../shared/forms.ts";
import { DecisionProvider } from "../../src/components/DecisionDialog";
import { Editor } from "../../src/features/editor/Editor";
import { OptionsEditor } from "../../src/features/editor/OptionsEditor";
import { Results } from "../../src/features/results/Results";
import { filterRows, noResultFilters } from "../../src/features/results/resultFilters";
import { Toaster } from "sonner";

const values = () => screen.getAllByRole<HTMLInputElement>("textbox").map((input) => input.value);

test("las opciones se agregan con Enter, se pegan como lista y se quitan", () => {
  function Host() {
    const [options, setOptions] = useState(["Uno"]);
    return <OptionsEditor options={options} change={setOptions} />;
  }
  render(<Host />);
  fireEvent.keyDown(screen.getByLabelText("Opción 1"), { key: "Enter" });
  const second = screen.getByLabelText("Opción 2");
  expect(document.activeElement).toBe(second);
  fireEvent.paste(second, { clipboardData: { getData: () => "Dos\r\nTres\n\nUno" } });
  expect(values()).toEqual(["Uno", "Dos", "Tres", "Uno"]);
  expect(screen.getByText("Esta opción está repetida.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Quitar opción 4" }));
  expect(values()).toEqual(["Uno", "Dos", "Tres"]);
});

test("eliminar una pregunta se puede deshacer y Ctrl+S guarda", async () => {
  const fetch = vi.fn(async (_url: string, init?: RequestInit) => Response.json({ ...form, draft: JSON.parse(String(init?.body)).draft }));
  vi.stubGlobal("fetch", fetch);
  const form: FormRecord = { id: crypto.randomUUID(), slug: null, version: 0, revision: 0, closed: false, kind: "form", draft: { ...blank(), questions: [{ ...question(), title: "Primera" }, { ...question(), title: "Segunda" }] } };
  render(<DecisionProvider><Editor form={form} back={vi.fn()} /><Toaster /></DecisionProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
  expect(screen.queryByRole("button", { name: /Primera/ })).toBeNull();
  fireEvent.click(await screen.findByText("Deshacer"));
  expect(screen.getByRole("button", { name: /Primera/ })).toBeTruthy();
  fireEvent.keyDown(window, { key: "s", ctrlKey: true });
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Título del formulario"), { target: { value: "Otro" } });
  fireEvent.keyDown(window, { key: "s", ctrlKey: true });
  await screen.findByText("Borrador guardado.");
  expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toMatchObject({ publish: false, draft: { title: "Otro" } });
});

const name = { ...question(), title: "NOMBRE" };
const group = { ...question(), title: "GRUPO", type: "select" as const, options: ["3°A", "3°B"] };
const link = { ...question(), title: "LINK", type: "url" as const };
const row = (id: string, created: string, who: string, where: string, url: string) =>
  ({ id, created, version: 1, answers: { [name.id]: who, [group.id]: where, [link.id]: url } });
const data: ResultsData = {
  title: "TAREA 1", files: [], versions: [{ version: 1, body: { ...blank(), questions: [name, group, link] } }],
  rows: [row("a", "2026-12-01T10:00:00Z", "Zoe", "3°A", "https://a.uy/x"), row("b", "2026-12-02T10:00:00Z", "Ángel", "3°B", "javascript:alert(1)")],
};

test("los resultados muestran quién entregó, filtran por grupo y abren solo enlaces web", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(data)));
  const { container } = render(<DecisionProvider><Results id="x" back={vi.fn()} /></DecisionProvider>);
  await screen.findByText("Ángel", { selector: ".response-name" });
  const names = () => [...container.querySelectorAll(".response-name")].map((item) => item.textContent);
  expect(names()).toEqual(["Ángel", "Zoe"]);
  expect([...container.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["https://a.uy/x"]);
  fireEvent.change(screen.getByLabelText("Buscar en las respuestas"), { target: { value: "angel" } });
  expect(names()).toEqual(["Ángel"]);
  fireEvent.change(screen.getByLabelText("Buscar en las respuestas"), { target: { value: "" } });
  fireEvent.change(screen.getByLabelText("Filtrar por respuesta"), { target: { value: `${group.id}:3°A` } });
  expect(names()).toEqual(["Zoe"]);
  expect(screen.getByRole("button", { name: "Exportar 1 envío filtrado" })).toBeTruthy();
});

test("ordenar no altera los datos originales y deja al final a quien no tiene puntaje", () => {
  const scored = (id: string, correct?: number) => ({ id, created: "2026-12-01T10:00:00Z", version: 1, answers: {}, score: correct === undefined ? undefined : { correct, total: 4, scores: {} } });
  const rows = [scored("sin"), scored("alto", 4), scored("bajo", 1)];
  const sorted = filterRows({ ...data, rows }, { ...noResultFilters, sort: "score" }, new Map());
  expect(sorted.map((item) => item.id)).toEqual(["bajo", "alto", "sin"]);
  expect(rows[0].id).toBe("sin");
});
