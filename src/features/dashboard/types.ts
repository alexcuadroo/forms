import type { WorksheetBlocks } from '../worksheets/summary';
export type { WorksheetBlocks };
export type Row = {
  id: string;
  slug: string;
  title: string;
  closed: boolean;
  version: number;
  questions: number;
  responses: number;
  fileBytes: number;
  updated: string;
  accent?: string | null;
  blocks?: WorksheetBlocks | null;
};
export type Dashboard = {
  forms: Row[];
  storage: { quota: number; used: number };
  user: { name: string; plan: string; image?: string };
};
