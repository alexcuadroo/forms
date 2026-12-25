import { useState } from "react";
import { ArrowLeft, Eye, List, Monitor, Palette, Plus, Save, Send, Smartphone } from "lucide-react";
import { labels, publicDraft } from "../../../shared/forms.ts";
import { type Draft, type Form } from "../../models/forms";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { Runner } from "../runner/Runner";
import { QuestionEditor } from "./QuestionEditor";
import { ThemeEditor } from "./ThemeEditor";
import { useEditor } from "./useEditor";

const tabs = [
  [List, "Preguntas"],
  [Palette, "Diseño"],
  [Eye, "Vista previa"],
] as const;

export function Editor({ form, back }: { form: Form; back: () => void }) {
  const editor = useEditor(form, back);
  const { draft, tab, busy, operation, current } = editor;
  const worksheet = form.kind === "worksheet";
  const addLabel = worksheet ? "Añadir bloque" : "Añadir pregunta";
  return (
    <fieldset disabled={busy} className="editor shell">
      <legend className="visually-hidden">Editor del formulario</legend>
      <div className="bar">
        <button onClick={editor.leave}>
          <ArrowLeft />
          Panel
        </button>
        <div className="actions">
          <span className="save-status" role="status">
            {busy
              ? <><LoadingSpinner label={operation} />{operation}</>
              : editor.dirty ? "Cambios sin guardar" : "Cambios guardados"}
          </span>
          <button title="Guardar borrador (Ctrl + S)" onClick={() => void editor.persist(false)}>
            <Save />
            {operation === "Guardando…" ? operation : "Guardar borrador"}
          </button>
          <button className="primary" onClick={() => void editor.persist(true)}>
            <Send />
            {operation === "Publicando…" ? operation : form.version > 0 ? "Publicar cambios" : worksheet ? "Publicar ficha" : "Publicar"}
          </button>
        </div>
      </div>
      <input
        className="editorTitle"
        aria-label={worksheet ? "Título de la ficha" : "Título del formulario"}
        value={draft.title}
        onChange={(e) => editor.patch({ title: e.target.value })}
      />
      <nav aria-label="Secciones del editor">
        {tabs.map(([Icon, name]) => (
          <button
            className={tab === name ? "active" : ""}
            aria-pressed={tab === name}
            key={name}
            onClick={() => editor.setTab(name)}
          >
            <Icon />
            {worksheet && name === "Preguntas" ? "Bloques" : name}
          </button>
        ))}
      </nav>
      {tab === "Vista previa" ? (
        <Preview form={form} draft={draft} />
      ) : tab === "Diseño" ? (
        <ThemeEditor draft={draft} patch={editor.patch} upload={editor.uploadBackground} />
      ) : (
        <div className="editGrid">
          <aside className="card question-panel" aria-label="Preguntas">
            <h3>{worksheet ? "Bloques" : "Preguntas"} <span>{draft.questions.length}</span></h3>
            <div className="question-list">
              {draft.questions.map((item, i) => (
                <button
                  className={editor.selected === i ? "active" : ""}
                  aria-current={editor.selected === i ? "step" : undefined}
                  key={item.id}
                  title={item.title || labels[item.type]}
                  onClick={() => editor.select(i)}
                >
                  <span className="question-number">{i + 1}</span>
                  <span className="question-list-text">
                    <span className="question-list-label">{item.title || "Sin título"}</span>
                    <small>
                      {labels[item.type]}
                      {item.required && item.type !== "info" && " · Obligatoria"}
                      {item.rules.length > 0 && " · Condicional"}
                    </small>
                  </span>
                </button>
              ))}
            </div>
            <button className="question-add" onClick={editor.add}>
              <Plus />
              {addLabel}
            </button>
          </aside>
          {current ? (
            <QuestionEditor key={current.id} editor={editor} question={current} worksheet={worksheet} />
          ) : (
            <article className="card">
              <h2>{worksheet ? "Primer bloque" : "Primera pregunta"}</h2>
              <p>Elegí qué querés preguntar y cómo se responde. Podés ver el resultado en «Vista previa».</p>
              <button onClick={editor.add}>
                <Plus />
                {addLabel}
              </button>
            </article>
          )}
        </div>
      )}
    </fieldset>
  );
}

function Preview({ form, draft }: { form: Form; draft: Draft }) {
  const [mobile, setMobile] = useState(false);
  return (
    <>
      <div className="actions preview-devices" role="group" aria-label="Tamaño de vista previa">
        <button onClick={() => setMobile(false)} aria-pressed={!mobile}>
          <Monitor />
          Escritorio
        </button>
        <button onClick={() => setMobile(true)} aria-pressed={mobile}>
          <Smartphone />
          Móvil
        </button>
      </div>
      <Runner draft={publicDraft(draft)} mobile={mobile} requiresStudentName={form.kind === "worksheet"} />
    </>
  );
}
