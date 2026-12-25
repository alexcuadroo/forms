import type { Answers, Draft, FormKind } from './forms.ts';
import type { Score } from './worksheet-exercises.ts';

// Contratos JSON entre la API y el cliente. Las fechas se tipan como viajan.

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

export type FormSummary = {
  id: string;
  slug: string | null;
  title: string;
  closed: boolean;
  version: number;
  questions: number;
  responses: number;
  fileBytes: number;
  updated: string;
  kind: FormKind;
  accent?: string | null;
  blocks?: WorksheetBlocks | null;
};

/** Lo que ocupa la cuenta, sumando formularios, tareas y fichas. */
export type PlanUsage = { forms: number; openForms: number };

export type DashboardData = {
  forms: FormSummary[];
  storage: { quota: number; used: number };
  usage: PlanUsage;
  user: { name: string; plan: string; image?: string };
};

export type FormRecord = {
  id: string;
  slug: string | null;
  draft: Draft;
  version: number;
  revision: number;
  closed: boolean;
  kind: FormKind;
};

export type Group = { id: string; name: string };

export type PublishedForm = { body: Draft; version: number; requiresStudentName?: boolean };

export type ResultVersion = { version: number; body: Draft };
export type ResultFile = { id: string; name: string; mime: string; bytes: number };
export type ResultRow = {
  id: string;
  created: string;
  version: number;
  answers: Answers;
  student_name?: string | null;
  focus_losses?: number;
  abandoned?: boolean;
  score?: Score & { scores: Record<string, Score | null> };
};
export type ResultsData = {
  title: string;
  kind?: 'worksheet';
  rows: ResultRow[];
  versions: ResultVersion[];
  files: ResultFile[];
};
