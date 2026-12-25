/**
 * Límites de cada plan de auth-v2. El slug llega con la membresía; acá se define
 * qué permite en esta app. `null` significa sin límite.
 */
export type PlanLimits = {
  /** Bytes de imágenes y archivos, incluidos los que suben los estudiantes. */
  storage: number;
  /** Formularios, tareas y fichas publicados que reciben respuestas a la vez. */
  openForms: number | null;
  /** Total de formularios, tareas y fichas, en cualquier estado. */
  forms: number | null;
  groups: number | null;
};
export type Plan = { name: string; limits: PlanLimits };

const free: Plan = { name: 'Gratis', limits: { storage: 200e6, openForms: 5, forms: 20, groups: 3 } };
const plans = new Map<string, Plan>([
  ['gratis', free],
  ['pro', { name: 'Pro', limits: { storage: 500e6, openForms: 30, forms: 200, groups: 20 } }],
  ['plus', { name: 'Plus', limits: { storage: 1e9, openForms: null, forms: null, groups: null } }],
]);

/** Sin plan, o con uno que esta app no conoce, rigen los límites de Gratis. */
export const planOf = (slug: string): Plan => plans.get(slug) ?? free;
