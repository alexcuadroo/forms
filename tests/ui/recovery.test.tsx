import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { blank, question } from "../../shared/forms.ts";
import { DecisionProvider } from "../../src/components/DecisionDialog";
import { readAttempt, saveAttempt } from "../../src/features/runner/attempt";
import { PublicForm } from "../../src/features/runner/PublicForm";
import { initialRunner } from "../../src/features/runner/runnerState";

const first = { ...question(), title: "Primera" };
const link = { ...question(), title: "Enlace", type: "url" as const };
const body = { ...blank(), title: "Encuesta", questions: [first, link] };
const requests = vi.fn((_url: string, _init?: RequestInit): Response => Response.json({ ok: true }));

beforeEach(() => {
  sessionStorage.clear();
  requests.mockClear();
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) =>
    init?.method === "POST" ? requests(url, init) : Response.json({ body, version: 1, requiresStudentName: url.includes("ficha") }));
});
const open = (slug = "abcd") => render(<StrictMode><DecisionProvider><PublicForm slug={slug} /></DecisionProvider></StrictMode>);
const input = () => screen.findByRole<HTMLInputElement>("textbox");

test("al recargar recupera la respuesta, el paso y el envío; al terminar lo borra", async () => {
  open();
  fireEvent.change(await input(), { target: { value: "Hola" } });
  fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
  const token = readAttempt("abcd", 1)?.token;
  cleanup();
  open();
  await screen.findByRole("heading", { name: "Enlace" });
  expect(screen.getByText(/Recuperamos las respuestas/)).toBeTruthy();
  fireEvent.change(await input(), { target: { value: "docs.ejemplo.uy/trabajo" } });
  fireEvent.click(screen.getByRole("button", { name: /Enviar respuesta/ }));
  await screen.findByRole("heading", { name: /Gracias/ });
  const sent = JSON.parse(String(requests.mock.calls[0][1]?.body));
  expect(sent.token).toBe(token);
  expect(sent.answers).toEqual({ [first.id]: "Hola", [link.id]: "https://docs.ejemplo.uy/trabajo" });
  expect(readAttempt("abcd", 1)).toBeUndefined();
});

test("empezar de nuevo borra lo guardado", async () => {
  saveAttempt("abcd", 1, { token: "x", losses: 0, state: { ...initialRunner(false), answers: { [first.id]: "Vieja" } } });
  open();
  expect((await input()).value).toBe("Vieja");
  fireEvent.click(screen.getByRole("button", { name: "Empezar de nuevo" }));
  fireEvent.click(screen.getAllByText("Empezar de nuevo").at(-1)!);
  expect((await input()).value).toBe("");
  expect(readAttempt("abcd", 1)?.token).not.toBe("x");
});

test("recargar no borra las salidas ni evita el cierre pendiente", async () => {
  saveAttempt("ficha", 1, { token: "x", losses: 3, state: { ...initialRunner(true), phase: "blocked", studentName: "Ana" } });
  open("ficha");
  fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
  await screen.findByText(/Saliste de la ficha 3 veces/);
  expect(JSON.parse(String(requests.mock.calls[0][1]?.body))).toMatchObject({ token: "x", focusLosses: 3 });
});

test("un enlace inexistente se explica sin culpar a la conexión", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ error: "No encontrado." }, { status: 404 }));
  open("otro");
  await screen.findByRole("heading", { name: "No encontramos este formulario" });
});
