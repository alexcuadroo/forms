import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";

const maxZoom = 4;
const clampZoom = (value: number) => Math.min(maxZoom, Math.max(1, value));

export function ZoomableImage({ src, alt }: { src: string; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const titleId = useId();
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (zoom === 1) setOffset({ x: 0, y: 0 });
  }, [zoom]);

  function show() {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    dialog.current?.showModal();
  }

  function close() {
    dialog.current?.close();
  }

  function reset() {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }

  function zoomBy(step: number) {
    setZoom((current) => clampZoom(current + step));
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (zoom <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
    setDragging(true);
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    setOffset({
      x: drag.current.offsetX + event.clientX - drag.current.x,
      y: drag.current.offsetY + event.clientY - drag.current.y,
    });
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return (
    <>
      <figure className="activity-image">
        <button
          ref={trigger}
          type="button"
          className="activity-image-button"
          aria-label={`Ampliar imagen. ${alt}`}
          aria-haspopup="dialog"
          onClick={show}
        >
          <img src={src} alt={alt} loading="lazy" />
          <span className="activity-image-zoom" aria-hidden="true">
            <Maximize2 />
            Ampliar
          </span>
        </button>
        <figcaption>Tocá la imagen para verla en grande.</figcaption>
      </figure>

      <dialog
        ref={dialog}
        className="image-zoom"
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={() => {
          reset();
          trigger.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        onKeyDown={(event) => {
          if (event.key === "+" || event.key === "=") {
            event.preventDefault();
            zoomBy(0.5);
          } else if (event.key === "-") {
            event.preventDefault();
            zoomBy(-0.5);
          } else if (event.key === "0") {
            event.preventDefault();
            reset();
          }
        }}
      >
        <div className="image-zoom-bar">
          <h2 id={titleId}>Imagen ampliada</h2>
          <div className="image-zoom-controls">
            <button
              type="button"
              aria-label="Alejar imagen"
              title="Alejar"
              disabled={zoom <= 1}
              onClick={() => zoomBy(-0.5)}
            >
              <Minus aria-hidden="true" />
              <span>Alejar</span>
            </button>
            <output aria-live="polite">{Math.round(zoom * 100)}%</output>
            <button
              type="button"
              aria-label="Acercar imagen"
              title="Acercar"
              disabled={zoom >= maxZoom}
              onClick={() => zoomBy(0.5)}
            >
              <Plus aria-hidden="true" />
              <span>Acercar</span>
            </button>
            <button type="button" onClick={reset} disabled={zoom === 1 && !offset.x && !offset.y}>
              <RotateCcw aria-hidden="true" />
              <span>Ajustar</span>
            </button>
            <button
              type="button"
              className="image-zoom-close"
              aria-label="Cerrar imagen"
              title="Cerrar"
              onClick={close}
            >
              <X aria-hidden="true" />
              <span>Cerrar</span>
            </button>
          </div>
        </div>
        <div
          className={`image-zoom-stage${dragging ? " is-dragging" : ""}${zoom > 1 ? " can-pan" : ""}`}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          onDoubleClick={() => (zoom === 1 ? zoomBy(1) : reset())}
        >
          <img
            src={src}
            alt={alt}
            draggable={false}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              transition: dragging ? "none" : "transform 160ms ease",
            }}
          />
        </div>
        <p className="image-zoom-hint">
          {zoom > 1
            ? "Arrastrá para mover la imagen · Doble clic para ajustar"
            : "Usá Acercar o hacé doble clic para ver la imagen en detalle"}
        </p>
      </dialog>
    </>
  );
}
