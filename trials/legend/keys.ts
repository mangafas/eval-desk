/**
 * The keys folder for one legend arm.
 *
 *   after   this repository's keys, as they are
 *   before  the same keys with the meanings they had before brief 5b
 *           (trials/legend/before/<key>/meaning.md); every source is the
 *           current one, so only the legend and the meaning differ
 *
 * Core's keys are linked in both. Pass the result as `keysDir` (or
 * ARC_KEYS_DIR) to `openDesk`.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { CORE_ROOT, DESK_ROOT, linkKeys } from "../../src/world.ts";

export const BEFORE = join(DESK_ROOT, "trials/legend/before");
export type Arm = "before" | "after";

export function armKeys(arm: Arm, dir: string): string {
	const sources = [join(DESK_ROOT, "keys"), join(CORE_ROOT, "keys")];
	if (arm === "after") return linkKeys(join(dir, "keys"), sources);
	const swapped = join(dir, "before-keys");
	for (const key of readdirSync(BEFORE)) {
		const target = join(swapped, key);
		mkdirSync(target, { recursive: true });
		for (const file of readdirSync(join(DESK_ROOT, "keys", key)))
			if (file !== "meaning.md" && !existsSync(join(target, file))) symlinkSync(join(DESK_ROOT, "keys", key, file), join(target, file));
		copyFileSync(join(BEFORE, key, "meaning.md"), join(target, "meaning.md"));
	}
	return linkKeys(join(dir, "keys"), [swapped, ...sources]);
}

if (import.meta.main) {
	const [arm, dir] = process.argv.slice(2);
	if ((arm !== "before" && arm !== "after") || !dir) throw new Error("usage: node trials/legend/keys.ts before|after <dir>");
	console.log(armKeys(arm, dir));
}
