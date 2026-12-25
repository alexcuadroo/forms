import type { KeyboardEvent } from "react";

const directions: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

export function focusCell(root: HTMLElement | null, cell: string) {
  const target = root?.querySelector<HTMLElement>(`[data-cell="${cell}"]`);
  target?.focus();
  return Boolean(target);
}

/** Mueve el foco con las flechas, salteando los casilleros bloqueados. */
export function moveCell(event: KeyboardEvent, root: HTMLElement | null, cell: string, grid: string[]) {
  const direction = directions[event.key];
  if (!root || !direction) return false;
  event.preventDefault();
  const [dr, dc] = direction;
  let [r, c] = cell.split(",").map(Number);
  do {
    r += dr;
    c += dc;
  } while (grid[r]?.[c] !== undefined && !focusCell(root, `${r},${c}`));
  return true;
}
