import { useId } from "react";
import { useModalDialog } from "../../hooks/useModalDialog";
import { ShieldX } from "lucide-react";

export function IntegrityWarning({
  count,
  onDismiss,
}: {
  count: number;
  onDismiss: () => void;
}) {
  const dialog = useModalDialog();
  const titleId = useId();
  const descriptionId = useId();

  return (
    <dialog
      ref={dialog}
      className="integrity-warning"
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => event.preventDefault()}
    >
      <span className="integrity-warning-mark" aria-hidden="true">
        <ShieldX />
      </span>
      <span className="integrity-warning-count">Aviso {count} de 2</span>
      <h2 id={titleId}>
        {count > 1 ? "Segunda salida registrada" : "Saliste de la ficha"}
      </h2>
      <p id={descriptionId}>
        Durante una ficha digital no se permite cambiar de pestaña, ventana ni
        aplicación. Esta salida quedó registrada.
      </p>
      <p className="integrity-warning-danger">
        {count > 1
          ? "Si volvés a salir, la ficha se cierra y se entrega con lo que hayas respondido."
          : "Tus respuestas siguen acá. A la tercera salida, la ficha se cierra y se entrega como esté."}
      </p>
      <div className="actions">
        <button autoFocus onClick={onDismiss}>
          Volver a la ficha
        </button>
      </div>
    </dialog>
  );
}
