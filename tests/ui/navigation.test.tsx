import { lazy, StrictMode, Suspense } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { api } from "../../src/api/client";
import { useResource } from "../../src/hooks/useResource";
import { navigate, useNavigationBlocker, useRoute } from "../../src/lib/navigation";
import { loginReturningTo, parseRoute, routeUrl } from "../../src/lib/route";

const id = "11111111-2222-3333-4444-555555555555";

test("la ruta se conserva al pasar por la URL y por el login", () => {
  for (const search of ["", "?tab=tasks", `?form=${id}`, `?results=${id}`, `?tab=worksheets&results=${id}`]) {
    expect(routeUrl(parseRoute(search))).toBe("/" + search);
    const login = loginReturningTo("https://auth.test/login?redirect=https%3A%2F%2Fforms.test%2F", "https://forms.test/" + search);
    expect(new URL(login).searchParams.get("redirect")).toBe("https://forms.test/" + search);
  }
  expect(parseRoute("?form=no-es-un-id")).toEqual({ tab: "form", screen: "list" });
});

test("«atrás» con cambios sin guardar espera la confirmación", async () => {
  const blocked = vi.fn<(proceed: () => void) => void>();
  function Screen({ dirty }: { dirty: boolean }) {
    const route = useRoute();
    useNavigationBlocker(dirty, blocked);
    return <p>{route.screen}</p>;
  }
  const view = render(<Screen dirty={false} />);
  act(() => navigate({ tab: "form", screen: "edit", id }));
  view.rerender(<Screen dirty />);
  history.back();
  await waitFor(() => expect(blocked).toHaveBeenCalledOnce());
  await waitFor(() => expect(location.search).toBe(`?form=${id}`));
  expect(screen.getByText("edit")).toBeTruthy();
  blocked.mock.calls[0][0]();
  await waitFor(() => expect(screen.getByText("list")).toBeTruthy());
});

test("al recargar conserva los datos anteriores hasta recibir los nuevos", async () => {
  let release: (response: Response) => void = () => {};
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json("uno"))
    .mockReturnValueOnce(new Promise<Response>((resolve) => { release = resolve; }));
  vi.stubGlobal("fetch", fetch);
  let reload = () => {};
  function Screen() {
    const resource = useResource<string>("/dato");
    reload = resource.reload;
    return <p>{resource.data ?? "Cargando"}</p>;
  }
  render(<Screen />);
  await screen.findByText("uno");
  act(() => reload());
  expect(screen.getByText("uno")).toBeTruthy();
  await act(async () => release(Response.json("dos")));
  await screen.findByText("dos");
});

test("mostrar un componente diferido no descarta los datos ya leídos", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json("dato")));
  let mounts = 0;
  const Child = lazy(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    return { default: function Child() { return <input aria-label="borrador" ref={(node) => { if (node) mounts++; }} />; } };
  });
  function Screen() {
    const { data } = useResource<string>("/diferido");
    return data ? <Child /> : <p>Cargando</p>;
  }
  render(<StrictMode><Suspense fallback={<p>Módulo</p>}><Screen /></Suspense></StrictMode>);
  const input = await screen.findByLabelText("borrador");
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(mounts).toBeGreaterThan(0);
  expect(screen.getByLabelText("borrador")).toBe(input);
});

test("una respuesta que no es JSON no expone el error del parser", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>502</html>", { status: 502 })));
  await expect(api("/x")).rejects.toMatchObject({ status: 502, message: expect.stringContaining("no está disponible") });
});
