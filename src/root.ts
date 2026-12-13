import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** This repository: the desk's keys, home.json, definitions and evidence. */
export const DESK_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
