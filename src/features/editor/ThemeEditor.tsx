import { ArrowRight, Image } from "lucide-react";
import { fonts } from "../../../shared/forms.ts";
import type { Draft } from "../../models/forms";
import { contrast } from "../../utils/contrast";
import { MediaPicker } from "./MediaPicker";
import { appName } from "../../config";

export function ThemeEditor({ draft, patch, upload }: { draft: Draft; patch: (patch: Partial<Draft>) => void; upload: (file: File) => Promise<void> }) {
  const image = draft.theme.image ? `/api/admin/files/${draft.theme.image}` : undefined;
  return (
    <div className="theme-layout">
      <section className="card fields theme-controls" aria-labelledby="theme-heading">
        <div className="theme-heading">
          <h2 id="theme-heading">Diseño del formulario</h2>
          <p className="field-hint">Dale tu estilo. Los cambios se ven al instante.</p>
        </div>
        <div className="theme-basics">
          <label className="font-control">
            Fuente
            <select value={draft.theme.font} onChange={(e) => patch({ theme: { ...draft.theme, font: e.target.value } })}>
              {fonts.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <div className="theme-colors">
            {(["accent", "background"] as const).map((k) => (
              <label className="color-control" key={k}>
                {k === "accent" ? "Acento" : "Fondo"}
                <span className="color-value">
                  <input type="color" aria-label={k === "accent" ? "Color de acento" : "Color de fondo"} value={draft.theme[k]} onChange={(e) => patch({ theme: { ...draft.theme, [k]: e.target.value } })} />
                  <span>{draft.theme[k].toUpperCase()}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        <section className="theme-image" aria-labelledby="image-heading">
          <h3 id="image-heading"><Image size={18} aria-hidden="true" />Imagen de fondo</h3>
          <MediaPicker bg id={draft.theme.image} upload={upload} remove={() => patch({ theme: { ...draft.theme, image: "" } })} />
          <p className="field-hint">Al subir una imagen, adaptamos el fondo y el acento a sus colores. Después podés ajustarlos.</p>
        </section>
      </section>
      <section className="theme-sample" aria-labelledby="sample-heading">
        <div className="sample-caption"><h3 id="sample-heading">Así se verá</h3><span>Muestra de estilo</span></div>
        <div className="sample-canvas" style={{
          fontFamily: `${draft.theme.font}, sans-serif`,
          backgroundColor: draft.theme.background,
          backgroundImage: image ? `linear-gradient(${draft.theme.background}db, ${draft.theme.background}db), url(${image})` : undefined,
          color: image ? "#202e29" : contrast(draft.theme.background),
        }}>
          <div className="sample-title">{draft.title || "Tu formulario"}</div>
          <div className="sample-question">
            <span>Pregunta 1</span>
            <h4>{draft.questions[0]?.title || "¿Qué te gustaría preguntar?"}</h4>
            <p>Así se verán tus preguntas y colores.</p>
            <div className="sample-answer">Tu respuesta…</div>
            <span className="sample-button" style={{ background: draft.theme.accent, color: contrast(draft.theme.accent) }}>Continuar <ArrowRight size={16} aria-hidden="true" /></span>
          </div>
          <span className="sample-brand">{appName}</span>
        </div>
        <p className="field-hint">Probá el recorrido completo en «Vista previa».</p>
      </section>
    </div>
  );
}
