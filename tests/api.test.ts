import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash, randomUUID } from "node:crypto";
import { createApp } from "../server/app.ts";
import { pool } from "../server/database/connection.ts";
import { origin } from "../server/config.ts";
import { blank, question } from "../shared/forms.ts";
import type { FormRow } from "../server/models/entities.ts";
import { canonicalJson } from '../shared/worksheet-contract.ts';

test("API conserva autenticación, publicación, resultados y reglas de borrado", async (t) => {
  const forms = new Map<string, FormRow>();
  const versions = new Map<
    string,
    { version: number; body: ReturnType<typeof blank> }
  >();
  const groups: { id: string; name: string }[] = [];
  const statements: string[] = [];
  const imports = new Map<string, { id: string; form_id: string | null; complete: boolean; media: object }>();
  const submissions = new Map<string, { id: string; form: string; version: number; answers: object; student_name: string | null; abandoned: boolean }>();
  const user = {
    id: "teacher",
    name: "Docente",
    email: "docente@example.com",
    username: null,
    image: null,
  };
  let authenticated = true;
  let allowed = true;
  let plan = "pro";
  let authDown = false;
  let forwardedCookie = "";
  let forwardedToken = "";
  const access = () => ({
    authenticated,
    allowed: authenticated && allowed,
    reason: !authenticated
      ? "no_session"
      : allowed
        ? null
        : "membership_missing",
    app: {
      id: "app",
      slug: "forms",
      name: "Forms",
      status: "active",
      authzVersion: 1,
    },
    ...(authenticated
      ? {
          user,
          ...(allowed
            ? {
                membership: {
                  status: "active",
                  plan: { slug: plan, name: plan },
                  roles: [{ slug: "docente", name: "Docente" }],
                  permissions: [],
                  expiresAt: null,
                },
              }
            : {}),
        }
      : {}),
  });
  const importActor = {
    id: user.id,
    role: "docente",
    name: user.name,
    plan: "pro",
  };
  const previousToken = process.env.AUTH_SERVICE_TOKEN;
  process.env.AUTH_SERVICE_TOKEN = "test-token";
  t.after(() => {
    if (previousToken === undefined) delete process.env.AUTH_SERVICE_TOKEN;
    else process.env.AUTH_SERVICE_TOKEN = previousToken;
  });
  const query = async (sql: string, args: any[] = []) => {
    statements.push(sql);
    let rows: any[] = [];
    if (sql.startsWith("INSERT INTO forms")) {
      const form = {
        id: args[0],
        owner: args[1],
        kind: args[3] ?? 'form',
        draft: args[2],
        revision: 0,
        version: 0,
        closed: false,
        slug: null,
      };
      forms.set(form.id, form);
      rows = [form];
    } else if (sql.startsWith("SELECT count(*)::int AS forms")) {
      const mine = [...forms.values()].filter((f) => f.owner === args[0]);
      rows = [{ forms: mine.length, openForms: mine.filter((f) => f.version > 0 && !f.closed).length }];
    } else if (sql.startsWith("SELECT id, name FROM groups")) {
      rows = groups;
    } else if (sql.startsWith("INSERT INTO groups")) {
      rows = [{ id: args[0], name: args[2] }];
      groups.push(rows[0]);
    } else if (sql.startsWith('SELECT * FROM worksheet_imports WHERE source')) {
      const receipt = imports.get(JSON.stringify(args));
      rows = receipt ? [receipt] : [];
    } else if (sql.startsWith('INSERT INTO worksheet_imports')) {
      imports.set(JSON.stringify(args.slice(1, 6)), { id: args[0], form_id: args[6], media: args[7], complete: args[8] });
    } else if (sql.startsWith('SELECT f.slug FROM responses')) {
      const submitted = submissions.get(args[0]);
      if (submitted) rows = [{ slug: forms.get(submitted.form)?.slug }];
    } else if (sql.startsWith('INSERT INTO responses')) {
      submissions.set(args[0], { id: args[0], form: args[1], version: args[2], answers: args[3], student_name: args[4], abandoned: args[6] });
    } else if (sql.startsWith('SELECT * FROM responses WHERE form')) {
      rows = [...submissions.values()].filter(response => response.form === args[0]);
    } else if (sql.startsWith("SELECT * FROM forms WHERE id")) {
      const form = forms.get(args[0]);
      rows = form?.owner === args[1] ? [{ ...form }] : [];
    } else if (sql.startsWith("SELECT * FROM forms WHERE slug")) {
      rows = [...forms.values()].filter((f) => f.slug === args[0]);
    } else if (sql.startsWith("SELECT * FROM versions")) {
      const version = versions.get(`${args[0]}:${args[1]}`);
      rows = version ? [version] : [];
    } else if (sql.startsWith("INSERT INTO versions")) {
      versions.set(`${args[0]}:${args[1]}`, {
        version: args[1],
        body: args[2],
      });
    } else if (sql.startsWith("UPDATE forms SET draft")) {
      const form = forms.get(args[0])!;
      Object.assign(form, {
        draft: args[1],
        slug: args[2],
        version: args[3],
        revision: form.revision + 1,
      });
      rows = [form];
    } else if (sql.startsWith("UPDATE forms SET closed")) {
      const form = forms.get(args[0])!;
      form.closed = args[1];
      rows = [form];
    } else if (sql.startsWith("SELECT version,body FROM versions")) {
      rows = [...versions.entries()]
        .filter(([key]) => key.startsWith(args[0] + ":"))
        .map(([, v]) => v);
    } else if (sql.startsWith("SELECT body FROM versions")) {
      rows = [...versions.entries()]
        .filter(([key]) => key.startsWith(args[0] + ":"))
        .map(([, v]) => ({ body: v.body }));
    } else if (sql.startsWith("DELETE FROM forms")) {
      forms.delete(args[0]);
      for (const receipt of imports.values()) if (receipt.form_id === args[0]) receipt.form_id = null;
    }
    return { rows, rowCount: rows.length };
  };
  // Replace only external dependencies; requests still traverse real routes,
  // middleware, controllers, services and repositories.
  t.mock.method(pool, "query", query);
  t.mock.method(pool, "connect", async () => ({ query, release() {} }));
  const realFetch = globalThis.fetch;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).endsWith("/api/internal/authorize")) {
        const headers = new Headers(init?.headers);
        forwardedCookie = headers.get("cookie") ?? "";
        forwardedToken = headers.get("authorization") ?? "";
        if (authDown) return Response.json({}, { status: 500 });
        return Response.json(access());
      }
      if (String(url).endsWith("/api/auth/sign-out")) {
        return new Response(null, {
          status: 204,
          headers: {
            "set-cookie":
              "authv2.session_token=; Path=/; Max-Age=0; HttpOnly; Secure",
          },
        });
      }
      return realFetch(url, init);
    },
  );
  const server = createApp().listen(0, "127.0.0.1");
  t.after(
    () =>
      new Promise<void>((resolve, reject) =>
        server.close((e) => (e ? reject(e) : resolve())),
      ),
  );
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}/api`;
  async function request(
    url: string,
    method = "GET",
    body?: unknown,
    requestOrigin = origin,
  ) {
    const response = await fetch(base + url, {
      method,
      headers: { Origin: requestOrigin, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  assert.equal((await request("/health")).status, 200);
  assert.equal((await request("/unknown")).status, 404);
  const malformed = await fetch(base + "/admin/forms", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: '{"broken":',
  });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), {
    error: "El cuerpo de la solicitud no contiene JSON válido.",
  });
  assert.equal(
    (await request("/admin/forms", "POST", {}, "https://other.example")).status,
    403,
  );
  assert.deepEqual((await request("/session")).body, {
    authenticated: false,
    user: null,
  });
  assert.equal((await request("/access")).body.allowed, true);
  authenticated = false;
  const denied = await request("/admin/forms");
  assert.equal(denied.status, 401);
  assert.match(denied.body.login, /login\?redirect=/);
  authenticated = true;
  allowed = false;
  const forbidden = await request("/admin/forms");
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.denied, true);
  assert.equal(forbidden.body.reason, "membership_missing");
  allowed = true;
  authDown = true;
  assert.equal((await request("/admin/forms")).status, 503);
  authDown = false;
  const withCookie = await fetch(base + "/admin/forms", {
    headers: { Origin: origin, Cookie: "authv2.session_token=abc" },
  });
  assert.equal(withCookie.status, 200);
  assert.equal(forwardedCookie, "authv2.session_token=abc");
  assert.equal(forwardedToken, "Bearer test-token");
  const logout = await fetch(base + "/logout", {
    method: "POST",
    headers: { Origin: origin },
  });
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get("set-cookie") ?? "", /authv2\.session_token=/);

  const created = await request("/admin/forms", "POST");
  assert.equal(created.status, 201);
  const id = created.body.id;
  assert.equal((await request(`/admin/forms/${id}`)).body.id, id);
  assert.equal((await request("/admin/forms/not-a-uuid")).status, 404);
  const draft = {
    ...blank(),
    questions: [{ ...question(), title: "Pregunta" }],
  };
  const published = await request(`/admin/forms/${id}`, "PUT", {
    draft,
    revision: 0,
    publish: true,
  });
  assert.equal(published.status, 200);
  assert.equal(published.body.version, 1);
  assert.equal(published.body.slug.length, 4);
  const slug = published.body.slug;
  assert.deepEqual((await request(`/public/${slug}`)).body.body, draft);
  assert.equal(
    (await request(`/admin/forms/${id}`, "PUT", { draft, revision: 0 })).status,
    409,
  );
  assert.equal((await request(`/admin/forms/${id}`, "DELETE")).status, 409);
  assert.equal(
    (await request(`/admin/forms/${id}/results`)).body.versions.length,
    1,
  );
  assert.equal(
    (
      await request(`/public/${slug}/responses`, "POST", {
        token: randomUUID(),
        version: 1,
        answers: {},
      })
    ).status,
    200,
  );
  assert.equal(
    (await request(`/admin/forms/${id}/state`, "POST", { closed: true })).body
      .closed,
    true,
  );
  assert.equal((await request(`/public/${slug}`)).status, 410);
  assert.equal((await request(`/admin/forms/${id}`, "DELETE", {})).status, 409);
  assert.equal(
    (await request(`/admin/forms/${id}`, "DELETE", { closed: true })).status,
    200,
  );
  assert.equal((await request(`/admin/forms/${id}`)).status, 404);
  assert.ok(statements.includes("ROLLBACK"));
  assert.ok(statements.includes("COMMIT"));

  await t.test('importa y versiona una ficha interactiva con entregas identificadas', async () => {
    const secret = randomUUID();
    const previousSecret = process.env.FORMS_IMPORT_SECRET;
    process.env.FORMS_IMPORT_SECRET = secret;
    t.after(() => {
      if (previousSecret === undefined) delete process.env.FORMS_IMPORT_SECRET;
      else process.env.FORMS_IMPORT_SECRET = previousSecret;
    });
    const worksheet = { title: 'Ficha mixta', activities: [{ sourceActivityId: randomUUID(), blocks: [
      { type: 'info', title: 'Lectura', description: 'Material para leer.' },
      { type: 'exercise', title: 'Sopa', exercise: { kind: 'word_search', grid: ['SOL', 'XYZ'], words: ['SOL'] } },
      { type: 'long', title: 'Pregunta', grading: { kind: 'reference', value: 'Solo docente' } },
    ] }] };
    const source = { app: 'decabeza', worksheetId: randomUUID(), snapshotHash: createHash('sha256').update(canonicalJson({ schemaVersion: 1, worksheet })).digest('hex') };
    async function sendImport(signature: string, copyId?: string) {
      const response = await fetch(base + '/internal/v1/worksheet-imports', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signature}` }, body: JSON.stringify({ schemaVersion: 1, worksheet, source, actor: importActor, copyId }) });
      return { status: response.status, body: await response.json() };
    }
    assert.equal((await sendImport('bad')).status, 401);
    const imported = await sendImport(secret);
    assert.equal(imported.status, 201);
    const formId = imported.body.formId;
    const retry = await sendImport(secret);
    assert.equal(retry.status, 200);
    assert.equal(retry.body.formId, formId);
    const teacher = (await request(`/admin/forms/${formId}`)).body;
    assert.equal(teacher.kind, 'worksheet');
    const activated = (await request(`/admin/forms/${formId}`, 'PUT', { draft: teacher.draft, revision: teacher.revision, publish: true })).body;
    const publicUrl = `/public/${activated.slug}`;
    const view = (await request(publicUrl)).body;
    assert.equal(view.requiresStudentName, true);
    assert.doesNotMatch(JSON.stringify(view), /Solo docente|grading/);
    const questionId = teacher.draft.questions[1].id;
    const response = { token: randomUUID(), version: 1, answers: { [questionId]: ['0,2:0,0'] } };
    assert.equal((await request(`${publicUrl}/responses`, 'POST', response)).status, 400);
    assert.equal((await request(`${publicUrl}/responses`, 'POST', { ...response, studentName: '  ' })).status, 400);
    assert.equal((await request(`${publicUrl}/responses`, 'POST', { ...response, studentName: '  Ana Ñíguez  ' })).status, 200);
    assert.equal((await request(`${publicUrl}/responses`, 'POST', { ...response, studentName: 'Otro nombre' })).status, 200);
    const saved = (await request(`/admin/forms/${formId}/results`)).body.rows;
    assert.equal(saved.length, 1);
    assert.equal(saved[0].student_name, 'Ana Ñíguez');
    assert.equal(saved[0].score.correct, 1);
    assert.equal(saved[0].score.total, 1);
    // El cierre por salidas guarda lo válido, omite el resto y no pisa una entrega.
    const readingId = teacher.draft.questions[2].id;
    const abandoned = { token: randomUUID(), version: 1, studentName: 'Beto', focusLosses: 3, answers: { [questionId]: ['0,0:0,2'], [readingId]: { roto: 1 }, ajena: 'x' } };
    assert.equal((await request(`${publicUrl}/abandon`, 'POST', abandoned)).status, 200);
    assert.equal((await request(`${publicUrl}/abandon`, 'POST', { ...abandoned, token: randomUUID(), answers: undefined, studentName: 'Caro' })).status, 200);
    assert.equal((await request(`${publicUrl}/abandon`, 'POST', { ...abandoned, token: response.token })).status, 200);
    const closed = (await request(`/admin/forms/${formId}/results`)).body.rows;
    const of = (name: string) => closed.find((row: { student_name: string }) => row.student_name === name);
    assert.equal(closed.length, 3);
    assert.deepEqual(of('Beto').answers, { [questionId]: ['0,0:0,2'] });
    assert.equal(of('Beto').abandoned, true);
    assert.equal(of('Beto').score.correct, 1);
    assert.deepEqual(of('Caro').answers, {});
    assert.equal(of('Ana Ñíguez').abandoned, false);
    assert.doesNotMatch(JSON.stringify((await request(publicUrl)).body), /Ana Ñíguez/);
    await request(`/admin/forms/${formId}/state`, 'POST', { closed: true });
    assert.equal((await request(`/admin/forms/${formId}`, 'DELETE', { closed: true })).status, 200);
    assert.equal((await sendImport(secret)).status, 410);
    assert.notEqual((await sendImport(secret, randomUUID())).body.formId, formId);
  });

  await t.test('rechaza identificadores inválidos sin llegar a la base', async () => {
    const form = (await request('/admin/forms', 'POST')).body.id;
    assert.equal((await request(`/admin/forms/${form}/results`)).body.title, blank().title);
    assert.equal((await request(`/admin/forms/${form}/state`, 'POST')).status, 400);
    assert.equal((await request(`/admin/forms/${form}/results/no-es-un-id`, 'DELETE')).status, 404);
    assert.equal((await request('/public/abcd/upload/no/tampoco', 'DELETE')).status, 400);
  });

  await t.test('aplica los límites del plan sin afectar lo que ya está abierto', async () => {
    forms.clear();
    plan = 'gratis';
    const publish = (form: { id: string; revision: number }) =>
      request(`/admin/forms/${form.id}`, 'PUT', { draft, revision: form.revision, publish: true });
    const opened: { id: string; slug: string; revision: number }[] = [];
    for (let i = 0; i < 5; i++) opened.push((await publish((await request('/admin/forms', 'POST')).body)).body);
    const sixth = (await request('/admin/forms', 'POST')).body;
    const rejected = await publish(sixth);
    assert.equal(rejected.status, 409);
    assert.match(rejected.body.error, /plan Gratis permite hasta 5 .* abiertos/);
    assert.equal(forms.get(sixth.id)?.version, 0);
    assert.equal((await request(`/admin/forms/${sixth.id}`, 'PUT', { draft, revision: 0 })).status, 200);
    // Actualizar algo ya abierto no ocupa otro lugar.
    assert.equal((await publish(opened[0])).status, 200);
    await request(`/admin/forms/${opened[0].id}/state`, 'POST', { closed: true });
    assert.equal((await publish({ id: sixth.id, revision: 1 })).status, 200);
    const reopen = () => request(`/admin/forms/${opened[0].id}/state`, 'POST', { closed: false });
    assert.equal((await reopen()).status, 409);
    plan = 'plus';
    assert.equal((await reopen()).status, 200);

    // Al bajar de plan queda por encima del límite, pero todo sigue abierto.
    plan = 'desconocido';
    assert.deepEqual((await request('/admin/forms')).body.usage, { forms: 6, openForms: 6 });
    assert.equal((await request(`/public/${opened[0].slug}`)).status, 200);
    for (let i = 6; i < 20; i++) assert.equal((await request('/admin/forms', 'POST')).status, 201);
    const full = await request('/admin/forms', 'POST');
    assert.equal(full.status, 409);
    assert.match(full.body.error, /hasta 20 .* en total/);

    for (const name of ['A', 'B', 'C']) assert.equal((await request('/admin/groups', 'POST', { name })).status, 201);
    assert.match((await request('/admin/groups', 'POST', { name: 'A' })).body.error, /ese nombre/);
    assert.match((await request('/admin/groups', 'POST', { name: 'D' })).body.error, /hasta 3 grupos/);
    const template = { title: 'T', groups: ['A'], format: 'link', links: 1, files: 1, categories: [] };
    assert.equal((await request('/admin/tasks', 'POST', template)).status, 409);
    plan = 'pro';
    assert.equal((await request('/admin/groups', 'POST', { name: 'D' })).status, 201);
    assert.equal((await request('/admin/tasks', 'POST', template)).status, 201);
  });

  await t.test('frena la búsqueda automatizada de enlaces', async () => {
    const statuses = [];
    for (let i = 0; i < 101; i++) statuses.push((await request('/public/zzzz')).status);
    assert.equal(statuses[0], 404);
    assert.equal(statuses.at(-1), 429);
  });
});
