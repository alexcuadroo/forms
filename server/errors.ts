export function fail(status: number, message: string, cause?: unknown): never {
  throw Object.assign(new Error(message, cause === undefined ? undefined : { cause }), { status });
}
