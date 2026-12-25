import { StrictMode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Toaster } from "sonner";
import { expect, test, vi } from "vitest";
import { blank, question } from "../../shared/forms.ts";
import type { FormRecord } from "../../shared/api.ts";
import { DecisionProvider } from "../../src/components/DecisionDialog";
import { Editor } from "../../src/features/editor/Editor";
import { editQuestion } from "../../src/features/editor/editQuestion";

const source = { ...question(), title: "Capital", type: "single" as const, options: ["Montevido", "Salto"], grading: { kind: "exact" as const, value: "Montevido" } };
const dependent = { ...question(), title: "Más", type: "long" as const, rules: [{ source: source.id, op: "es", value: "Montevido" }], grading: { kind: "reference" as const, value: "Pauta" } };

function open(back = vi.fn()) {
  const form: FormRecord = {
    id: crypto.randomUUID(), slug: null, version: 0, revision: 0, closed: false, kind: "worksheet",
    draft: { ...blank(), worksheetVersion: 1, questions: [source, dependent] },
  };
  render(<StrictMode><DecisionProvider><Editor form={form} back={back} /></DecisionProvider><Toaster /></StrictMode>);
  return back;
}
const blocksUnload = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

test("corregir una opción conserva la clave y las condiciones que la usan", () => {
  const { questions, keyLost } = editQuestion([source, dependent], 0, { options: ["Montevideo", "Salto"] });
  expect(keyLost).toBe(false);
  expect(questions[0].grading).toEqual({ kind: "exact", value: "Montevideo" });
  expect(questions[1].rules[0].value).toBe("Montevideo");
});

test("quitar o duplicar la opción correcta avisa que se perdió la clave", () => {
  expect(editQuestion([source], 0, { options: ["Salto"] })).toMatchObject({ keyLost: true, questions: [{ grading: undefined }] });
  expect(editQuestion([source], 0, { options: ["Salto", "Salto"] }).keyLost).toBe(true);
  expect(editQuestion([source], 0, { options: ["Montevido", "Montevido"] }).keyLost).toBe(true);
  expect(editQuestion([source], 0, { options: ["Montevido", "Paysandú"] }).keyLost).toBe(false);
});

test("la referencia docente se puede vaciar y volver a escribir", () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: /Más/ }));
  const field = () => screen.getByLabelText<HTMLTextAreaElement>("Referencia para el docente");
  fireEvent.change(field(), { target: { value: "" } });
  expect(field().value).toBe("");
  fireEvent.change(field(), { target: { value: "Nueva pauta" } });
  expect(field().value).toBe("Nueva pauta");
});

test("con cambios sin guardar pide confirmación al salir y al recargar", () => {
  const back = open();
  expect(blocksUnload()).toBe(false);
  fireEvent.change(screen.getByLabelText("Título de la ficha"), { target: { value: "Otro" } });
  expect(blocksUnload()).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Panel" }));
  expect(back).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Descartar y salir"));
  expect(back).toHaveBeenCalledOnce();
});

test("si la sesión vence al guardar, conserva el borrador y ofrece iniciar sesión", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Iniciá sesión.", login: "https://auth.test/login" }, { status: 401 })));
  open();
  const title = screen.getByLabelText<HTMLInputElement>("Título de la ficha");
  fireEvent.change(title, { target: { value: "Trabajo sin guardar" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar borrador" }));
  await screen.findByText(/Tu sesión venció/);
  expect(screen.getByText("Iniciar sesión")).toBeTruthy();
  await waitFor(() => expect(screen.getByText("Cambios sin guardar")).toBeTruthy());
  expect(title.value).toBe("Trabajo sin guardar");
});
