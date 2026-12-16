import test from "node:test";
import assert from "node:assert/strict";
import { checkDraft, visible } from "../shared/forms.ts";
import { blankTask, taskDraft, taskIssue } from "../shared/tasks.ts";

const base = { ...blankTask(), title: "TAREA 1", groups: ["3°A", "3°B"] };

test("plantilla con elección arma nombre, grupo, formato y condiciones", () => {
  const draft = taskDraft({ ...base, format: "choice", links: 2, files: 1 });
  assert.equal(checkDraft(draft, true), undefined);
  assert.deepEqual(draft.questions.map(q => q.title), ["NOMBRE", "GRUPO", "¿FORMATO?", "PEGA EL LINK 1", "PEGA EL LINK 2", "SUBE EL ARCHIVO"]);
  const [, group, format, link1, link2, file] = draft.questions;
  assert.deepEqual(group.options, ["3°A", "3°B"]);
  assert.equal(group.type, "select");
  assert.equal(link1.required, true);
  assert.equal(link2.required, false);
  const shown = (value: string) => visible(draft.questions, { [format.id]: value }).map(q => q.id);
  assert.ok(shown("LINK").includes(link1.id) && !shown("LINK").includes(file.id));
  assert.ok(shown("ARCHIVO").includes(file.id) && !shown("ARCHIVO").includes(link2.id));
});

test("plantilla de solo archivos no pregunta el formato", () => {
  const draft = taskDraft({ ...base, format: "file", files: 3, categories: ["PDF"] });
  assert.equal(checkDraft(draft, true), undefined);
  assert.equal(draft.questions.length, 5);
  assert.ok(draft.questions.slice(2).every(q => q.type === "file" && !q.rules.length && q.categories.join() === "PDF"));
});

test("valida la plantilla", () => {
  assert.equal(taskIssue(base), undefined);
  assert.match(taskIssue({ ...base, title: " " })!, /nombre/);
  assert.match(taskIssue({ ...base, groups: [] })!, /grupo/);
  assert.match(taskIssue({ ...base, links: 9 })!, /enlaces/);
  assert.match(taskIssue({ ...base, format: "file", categories: [] })!, /archivos/);
  assert.equal(taskIssue({ ...base, format: "link", categories: [] }), undefined);
});
