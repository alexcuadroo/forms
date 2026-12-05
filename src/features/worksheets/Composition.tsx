import {
  BookOpenText,
  CheckCheck,
  Grid3x3,
  Link2,
  ListChecks,
  ListOrdered,
  Paperclip,
  PenLine,
  Puzzle,
  Search,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { WorksheetBlocks } from './summary';

type CompositionItem = {
  key: keyof WorksheetBlocks;
  one: string;
  many: string;
  Icon: LucideIcon;
  interactive?: boolean;
};

const catalog: CompositionItem[] = [
  { key: 'info', one: 'lectura', many: 'lecturas', Icon: BookOpenText },
  { key: 'long', one: 'respuesta abierta', many: 'respuestas abiertas', Icon: PenLine },
  { key: 'short', one: 'respuesta breve', many: 'respuestas breves', Icon: PenLine },
  { key: 'bool', one: 'V/F', many: 'V/F', Icon: CheckCheck },
  { key: 'choice', one: 'opción múltiple', many: 'opciones múltiples', Icon: ListChecks },
  { key: 'wordSearch', one: 'sopa de letras', many: 'sopas de letras', Icon: Search, interactive: true },
  { key: 'crossword', one: 'crucigrama', many: 'crucigramas', Icon: Grid3x3, interactive: true },
  { key: 'fillBlanks', one: 'completar espacios', many: 'completar espacios', Icon: Puzzle, interactive: true },
  { key: 'matchColumns', one: 'unir columnas', many: 'unir columnas', Icon: Link2, interactive: true },
  { key: 'sentenceOrder', one: 'ordenar oración', many: 'ordenar oraciones', Icon: ListOrdered, interactive: true },
  { key: 'file', one: 'archivo', many: 'archivos', Icon: Paperclip, interactive: true },
];

function composition(blocks?: WorksheetBlocks | null) {
  if (!blocks) return [];
  return catalog
    .map((item) => ({ ...item, count: blocks[item.key] ?? 0 }))
    .filter((item) => item.count > 0);
}

export function CompositionChips({
  blocks,
  limit,
  className = '',
}: {
  blocks?: WorksheetBlocks | null;
  limit?: number;
  className?: string;
}) {
  const items = composition(blocks);
  const shown = limit ? items.slice(0, limit) : items;
  const rest = items.length - shown.length;
  return (
    <ul className={`composition-chips ${className}`.trim()} aria-label="Contenido de la ficha">
      {shown.map(({ key, one, many, count, Icon, interactive }) => (
        <li key={key} className={interactive ? 'interactive' : undefined}>
          <Icon aria-hidden="true" />
          <span>
            {count} {count === 1 ? one : many}
          </span>
        </li>
      ))}
      {rest > 0 && <li className="composition-rest">+{rest} más</li>}
    </ul>
  );
}
