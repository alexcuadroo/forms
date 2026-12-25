import { useEffect, useEffectEvent, useRef, useState } from "react";

/**
 * Detects the moments a student leaves the activity tab or window. It is a
 * deterrent, not a security boundary: browser dialogs, notifications, screen
 * readers, the file picker and the operating system can all steal focus.
 * The file picker is explicitly ignored so uploading a photo never counts.
 */
export function useIntegrityGuard({
  enabled,
  initialLosses,
  onExceeded,
}: {
  enabled: boolean;
  /** Salidas de antes de recargar la página. */
  initialLosses: number;
  onExceeded: (losses: number) => void;
}) {
  const [losses, setLosses] = useState(initialLosses);
  const [warning, setWarning] = useState<number | null>(null);
  const lossesRef = useRef(initialLosses);
  const warningRef = useRef(false);
  const resetEpisode = useRef<() => void>(() => undefined);
  const exceeded = useEffectEvent(onExceeded);

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    let suppressTimer: number | undefined;
    let episode = false;
    let suppress = false;
    const pending = new Set<number>();

    /** Como setTimeout, pero se cancela junto con el efecto. */
    function later(task: () => void, delay: number) {
      const id = window.setTimeout(() => {
        pending.delete(id);
        task();
      }, delay);
      pending.add(id);
    }

    function clearTimer() {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    }

    function countLeave() {
      if (suppress || episode || warningRef.current) return;
      const hidden = document.visibilityState === "hidden";
      if (!hidden && document.hasFocus()) return;
      episode = true;
      const next = lossesRef.current + 1;
      lossesRef.current = next;
      setLosses(next);
      if (next >= 3) {
        exceeded(next);
      } else {
        warningRef.current = true;
        setWarning(next);
      }
    }

    function schedule(delay: number) {
      if (suppress || episode || warningRef.current) return;
      clearTimer();
      timer = window.setTimeout(countLeave, delay);
    }

    function visibility() {
      if (document.visibilityState === "hidden") {
        schedule(2000);
      } else {
        clearTimer();
        if (!suppress) later(() => { episode = false; }, 500);
      }
    }

    function blur() {
      // Hidden tabs fire both events; only the visibility timer counts once.
      if (document.visibilityState === "hidden") return;
      schedule(2500);
    }

    function focus() {
      clearTimer();
      later(() => { if (!suppress) episode = false; }, 500);
      // Volver del selector sin elegir un archivo también reactiva el control.
      later(() => {
        if (!suppress) return;
        suppress = false;
        episode = false;
      }, 1000);
    }

    function isFilePicker(target: EventTarget | null) {
      const element = target instanceof Element ? target : null;
      return Boolean(element?.closest('input[type="file"], .upload'));
    }

    function fileIntent(event: Event) {
      if (!isFilePicker(event.target)) return;
      suppress = true;
      episode = true;
      clearTimer();
      if (suppressTimer !== undefined) window.clearTimeout(suppressTimer);
      // Never let a picker that does not blur the window suppress the guard forever.
      suppressTimer = window.setTimeout(() => {
        suppress = false;
        episode = false;
      }, 60000);
    }

    function fileDone(event: Event) {
      if (!isFilePicker(event.target)) return;
      later(() => {
        suppress = false;
        episode = false;
      }, 800);
    }

    resetEpisode.current = () => {
      clearTimer();
      episode = false;
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    document.addEventListener("pointerdown", fileIntent, true);
    document.addEventListener("click", fileIntent, true);
    document.addEventListener("change", fileDone, true);
    document.addEventListener("cancel", fileDone, true);
    return () => {
      for (const id of pending) window.clearTimeout(id);
      clearTimer();
      if (suppressTimer !== undefined) window.clearTimeout(suppressTimer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      document.removeEventListener("pointerdown", fileIntent, true);
      document.removeEventListener("click", fileIntent, true);
      document.removeEventListener("change", fileDone, true);
      document.removeEventListener("cancel", fileDone, true);
    };
  }, [enabled]);

  function dismissWarning() {
    warningRef.current = false;
    setWarning(null);
    resetEpisode.current();
  }

  return { losses, warning, dismissWarning };
}
