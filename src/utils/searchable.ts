/** Texto para comparar búsquedas sin distinguir mayúsculas ni tildes. */
export const searchable = (text: string) =>
  text.normalize("NFD").replace(/\p{Mn}/gu, "").toLocaleLowerCase("es").trim();
