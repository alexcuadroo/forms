import { blank, categories, question, type Draft, type Question } from './forms.ts';

export type TaskFormat = 'link' | 'file' | 'choice';
export type TaskTemplate = {
  title: string;
  groups: string[];
  format: TaskFormat;
  links: number;
  files: number;
  categories: string[];
};

export const taskFormats: Record<TaskFormat, string> = {
  link: 'Enlace',
  file: 'Archivo',
  choice: 'El estudiante elige',
};
export const maxTaskItems = 5;
export const maxGroupName = 60;

export const blankTask = (): TaskTemplate => ({
  title: '',
  groups: [],
  format: 'choice',
  links: 1,
  files: 1,
  categories: [...categories],
});

/** Valida la plantilla; devuelve el primer problema o undefined. */
export function taskIssue(t: unknown): string | undefined {
  if (!t || typeof t !== 'object') return 'Plantilla inválida.';
  const v = t as Partial<TaskTemplate>;
  if (typeof v.title !== 'string' || !v.title.trim() || v.title.length > 200) return 'Escribí el nombre de la tarea.';
  if (!Array.isArray(v.groups) || !v.groups.length) return 'Elegí al menos un grupo.';
  if (v.groups.length > 50 || v.groups.some(g => typeof g !== 'string' || !g.trim() || g.length > maxGroupName)) return 'Hay un grupo inválido.';
  if (new Set(v.groups).size !== v.groups.length) return 'Hay grupos repetidos.';
  if (!v.format || !Object.hasOwn(taskFormats, v.format)) return 'Elegí el formato de entrega.';
  const count = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= maxTaskItems;
  if (v.format !== 'file' && !count(v.links)) return `La cantidad de enlaces va de 1 a ${maxTaskItems}.`;
  if (v.format !== 'link') {
    if (!count(v.files)) return `La cantidad de archivos va de 1 a ${maxTaskItems}.`;
    if (!Array.isArray(v.categories) || !v.categories.length || v.categories.some(c => !categories.includes(c))) return 'Elegí qué archivos se aceptan.';
  }
  return undefined;
}

const make = (fields: Partial<Question>): Question => ({ ...question(), required: true, ...fields });

/** Arma el borrador del formulario a partir de la plantilla de tarea. */
export function taskDraft(t: TaskTemplate): Draft {
  const questions: Question[] = [
    make({ title: 'NOMBRE' }),
    make({ title: 'GRUPO', type: 'select', options: [...t.groups] }),
  ];
  let rule: (value: string) => Pick<Question, 'rules' | 'mode'> = () => ({ rules: [], mode: 'all' });
  if (t.format === 'choice') {
    const pick = make({ title: '¿FORMATO?', type: 'single', options: ['LINK', 'ARCHIVO'] });
    questions.push(pick);
    rule = value => ({ rules: [{ source: pick.id, op: 'es', value }], mode: 'any' });
  }
  const series = (n: number, label: string, fields: Partial<Question>, value: string) => {
    for (let i = 1; i <= n; i++)
      questions.push(make({
        ...fields,
        title: n > 1 ? `${label} ${i}` : label,
        required: i === 1,
        ...rule(value),
      }));
  };
  if (t.format !== 'file') series(t.links, 'PEGA EL LINK', { type: 'url' }, 'LINK');
  if (t.format !== 'link') series(t.files, 'SUBE EL ARCHIVO', { type: 'file', categories: [...t.categories] }, 'ARCHIVO');
  return { ...blank(), title: t.title.trim(), questions };
}
