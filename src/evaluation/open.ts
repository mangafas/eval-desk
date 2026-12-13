import { existsSync } from "node:fs";
import { join } from "node:path";
import { readHomeFile, sync } from "arc-object/src/core/sync.ts";
import { closeWorld } from "arc-object/src/core/world.ts";
import { DESK_ROOT } from "../root.ts";
import { openDesk } from "../world.ts";
import { migrateJudgements } from "./judgement.ts";

/** Use a dedicated evaluator home. Only the answering draft is visible to the consumer. */
export function openEvaluator(dataDir: string, root = DESK_ROOT) {
	const world = openDesk({ root, dataDir, keysDir: undefined });
	world.variants = false;
	try {
		const file = readHomeFile(join(DESK_ROOT, "home.json"));
		const population = file.populations!.evaluations;
		const keys = Object.fromEntries(population.keys.map((key) => [key, file.keys![key]]));
		const ids = new Set([population.backing, ...Object.values(keys).map((k) => k.backing!)]);
		const backings = Object.fromEntries([...ids].map((id) => [id, file.backings![id]]));
		if (!existsSync(join(root, "src/desk"))) backings.deskSources = { location: join(DESK_ROOT, "src") };
		sync(world, { populations: { evaluations: population }, keys, backings });
		migrateJudgements(world);
		return world;
	} catch (error) {
		closeWorld(world);
		throw error;
	}
}
