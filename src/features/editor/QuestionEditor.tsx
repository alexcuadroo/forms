import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import { categories, choice, labels, options } from "../../../shared/forms.ts";
import type { Kind, Q } from "../../models/forms";
import { ExerciseInput } from "../worksheets/ExerciseInput";
import { MediaPicker } from "./MediaPicker";
import { OptionsEditor } from "./OptionsEditor";
import { VisibilityRules } from "./VisibilityRules";
import type { useEditor } from "./useEditor";

type Props = { editor: ReturnType<typeof useEditor>; question: Q; worksheet: boolean };

export function QuestionEditor({ editor, question: q, worksheet }: Props) {
  const { selected, draft, edit } = editor;
  const tools = [
    { Icon: ArrowUp, title: "Subir", run: () => editor.move(-1), disabled: selected === 0 },
    { Icon: ArrowDown, title: "Bajar", run: () => editor.move(1), disabled: selected === draft.questions.length - 1 },
    { Icon: Copy, title: "Duplicar", run: editor.duplicate },
    { Icon: Trash2, title: "Eliminar", run: editor.remove },
  ];
  const kinds = (Object.entries(labels) as [Kind, string][]).filter(([kind]) =>
    (kind !== "info" || worksheet) && (kind !== "exercise" || q.type === "exercise"));
  return (
    <article className="card fields">
      <div className="bar">
        <h2>{worksheet ? "Bloque" : "Pregunta"} {selected + 1}</h2>
        <div className="actions">
          {tools.map(({ Icon, title, run, disabled }) => (
            <button key={title} aria-label={title} title={title} onClick={run} disabled={disabled}>
              <Icon />
            </button>
          ))}
        </div>
      </div>
      <label>
        {worksheet ? "Título del bloque" : "Pregunta"}
        <input
          value={q.title}
          // Una pregunta recién agregada se empieza a escribir por el título.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={!q.title}
          placeholder={worksheet ? "Título o consigna del bloque" : "¿Qué te gustaría preguntar?"}
          onChange={(e) => edit({ title: e.target.value })}
        />
      </label>
      <label>
        Descripción
        <textarea value={q.description} onChange={(e) => edit({ description: e.target.value })} />
      </label>
      <label className="response-type">
        {worksheet ? "Tipo de bloque" : "Tipo de respuesta"}
        <select
          value={q.type}
          disabled={q.type === "exercise"}
          onChange={(e) => edit({ type: e.target.value as Kind })}
        >
          {kinds.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
        </select>
      </label>
      {q.exercise && <ExerciseInput exercise={q.exercise} readOnly update={() => {}} />}
      {choice(q.type) && q.type !== "bool" && (
        <OptionsEditor options={q.options} change={(options) => edit({ options })} />
      )}
      {q.type === "file" && (
        <div>
          <p className="fields-legend">Archivos permitidos</p>
          {categories.map((category) => (
            <label className="check" key={category}>
              <input
                type="checkbox"
                checked={q.categories.includes(category)}
                onChange={(e) => edit({
                  categories: e.target.checked
                    ? [...q.categories, category]
                    : q.categories.filter((item) => item !== category),
                })}
              />
              {category}
            </label>
          ))}
        </div>
      )}
      {worksheet && <GradingFields q={q} edit={edit} />}
      {q.type !== "info" && (
        <label className="check">
          <input
            type="checkbox"
            checked={q.required}
            onChange={(e) => edit({ required: e.target.checked })}
          />
          Respuesta obligatoria
        </label>
      )}
      <MediaPicker
        id={q.media}
        upload={editor.uploadQuestionImage}
        remove={() => edit({ media: "" })}
      />
      <VisibilityRules q={q} prior={editor.prior} edit={edit} editRule={editor.editRule} />
    </article>
  );
}

function GradingFields({ q, edit }: { q: Q; edit: (patch: Partial<Q>) => void }) {
  if (choice(q.type) && q.type !== "multi")
    return (
      <label>
        Respuesta correcta
        <select
          value={q.grading?.kind === "exact" ? q.grading.value : ""}
          onChange={(e) => edit({ grading: e.target.value ? { kind: "exact", value: e.target.value } : undefined })}
        >
          <option value="">Revisión docente</option>
          {options(q).map((option, i) => <option key={`${i}-${option}`} value={option}>{option}</option>)}
        </select>
      </label>
    );
  const open = q.type === "long" || q.type === "short" || q.type === "url" || q.type === "file";
  if (q.grading?.kind === "reference" || (open && !q.grading))
    return <ReferenceField q={q} edit={edit} />;
  return null;
}

/** Una referencia vacía no es válida, así que el texto en curso vive acá. */
function ReferenceField({ q, edit }: { q: Q; edit: (patch: Partial<Q>) => void }) {
  const [text, setText] = useState(q.grading?.kind === "reference" ? q.grading.value : "");
  return (
    <label>
      Referencia para el docente
      <textarea
        value={text}
        placeholder="Opcional. Solo la ves vos al corregir."
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          edit({ grading: value.trim() ? { kind: "reference", value } : undefined });
        }}
      />
    </label>
  );
}
