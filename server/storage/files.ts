import path from "node:path";
export const directory = path.resolve(process.env.UPLOAD_DIR || "uploads");
export const limit = 10_000_000;
export { fileTypes as types } from "../../shared/files.ts";
