import type { Q } from '../../models/forms';

export type WorksheetBlocks = {
  info: number;
  long: number;
  short: number;
  bool: number;
  choice: number;
  file: number;
  exercise: number;
  wordSearch: number;
  crossword: number;
  fillBlanks: number;
  matchColumns: number;
  sentenceOrder: number;
};

export const emptyBlocks = (): WorksheetBlocks => ({
  info: 0,
  long: 0,
  short: 0,
  bool: 0,
  choice: 0,
  file: 0,
  exercise: 0,
  wordSearch: 0,
  crossword: 0,
  fillBlanks: 0,
  matchColumns: 0,
  sentenceOrder: 0,
});

export function summaryFromQuestions(questions: Q[]): WorksheetBlocks {
  const blocks = emptyBlocks();
  for (const q of questions) {
    if (q.type === 'info') blocks.info += 1;
    else if (q.type === 'long') blocks.long += 1;
    else if (q.type === 'short' || q.type === 'url') blocks.short += 1;
    else if (q.type === 'bool') blocks.bool += 1;
    else if (q.type === 'single' || q.type === 'multi' || q.type === 'select') blocks.choice += 1;
    else if (q.type === 'file') blocks.file += 1;
    else if (q.type === 'exercise') {
      blocks.exercise += 1;
      if (q.exercise?.kind === 'word_search') blocks.wordSearch += 1;
      else if (q.exercise?.kind === 'crossword') blocks.crossword += 1;
      else if (q.exercise?.kind === 'fill_blanks') blocks.fillBlanks += 1;
      else if (q.exercise?.kind === 'match_columns') blocks.matchColumns += 1;
      else if (q.exercise?.kind === 'sentence_order') blocks.sentenceOrder += 1;
    }
  }
  return blocks;
}

export function blockLabel(q: Q) {
  if (q.type === 'info') return 'Lectura';
  if (q.type === 'long') return 'Respuesta abierta';
  if (q.type === 'short') return 'Respuesta breve';
  if (q.type === 'url') return 'Enlace';
  if (q.type === 'bool') return 'Verdadero o falso';
  if (q.type === 'single') return 'Opción única';
  if (q.type === 'multi') return 'Selección múltiple';
  if (q.type === 'select') return 'Desplegable';
  if (q.type === 'file') return 'Archivo';
  switch (q.exercise?.kind) {
    case 'word_search': return 'Sopa de letras';
    case 'crossword': return 'Crucigrama';
    case 'fill_blanks': return 'Completar espacios';
    case 'match_columns': return 'Unir columnas';
    case 'sentence_order': return 'Ordenar oración';
    default: return 'Ejercicio';
  }
}
