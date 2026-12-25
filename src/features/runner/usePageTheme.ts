import { useEffect } from "react";

/** Extiende el fondo y el título del formulario al documento que lo contiene. */
export function usePageTheme(active: boolean, title: string, background: string) {
  useEffect(() => {
    if (!active) return;
    const { style } = document.documentElement;
    const previous = { title: document.title, background: style.backgroundColor };
    document.title = title;
    style.backgroundColor = background;
    return () => {
      document.title = previous.title;
      style.backgroundColor = previous.background;
    };
  }, [active, title, background]);
}
