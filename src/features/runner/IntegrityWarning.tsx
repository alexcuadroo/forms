import { useEffect, useId, useRef } from "react";
import { ShieldX } from "lucide-react";

export function IntegrityWarning({
  count,
  onDismiss,
}: {
  count: number;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => element?.close();
  }, []);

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
      {count > 1 && (
        <p className="integrity-warning-danger">
          Si volvés a salir, la ficha se cerrará y la entrega se enviará vacía.
        </p>
      )}
      <div className="actions">
        <button autoFocus onClick={onDismiss}>
          Volver a la ficha
        </button>
      </div>
    </dialog>
  );
}
