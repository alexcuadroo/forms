const date = new Intl.DateTimeFormat("es-UY", { dateStyle: "medium", timeStyle: "short" });
export const formatDate = (value: string) => date.format(new Date(value));
export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
