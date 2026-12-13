/**
 * Print every evaluation key's legend line as H3 renders it, for one arm or
 * both. Offline: renders the working set, runs no key.
 *
 *   node trials/legend/lines.ts [before|after]
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeWorld } from "arc-object/src/core/world.ts";
import { renderWorkingSet } from "arc-object/src/harness/working-set.ts";
import { openDesk, syncDesk } from "../../src/world.ts";
import { type Arm, armKeys } from "./keys.ts";

/** Arcs that list every evaluation key between them. */
export const HOLDERS = ["energyTransfer", "workbench", "step4Spike"];

export function legendLines(arm: Arm): string {
	const dir = mkdtempSync(join(tmpdir(), `legend-${arm}-`));
	const world = openDesk({ dataDir: join(dir, "data"), keysDir: armKeys(arm, dir) });
	try {
		syncDesk(world);
		const rendered = renderWorkingSet(world, HOLDERS, "H3");
		return rendered.slice(rendered.indexOf("keys:\n") + "keys:\n".length);
	} finally {
		closeWorld(world);
		rmSync(dir, { recursive: true, force: true });
	}
}

if (import.meta.main) {
	const arms = process.argv[2] ? [process.argv[2] as Arm] : (["before", "after"] as const);
	for (const arm of arms) console.log(`## ${arm}\n\n${legendLines(arm)}\n`);
}
