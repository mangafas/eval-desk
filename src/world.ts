/**
 * The eval desk is a layer on arc-object. It opens an ordinary arc world whose
 * root is this repository, whose keys are core's plus this repository's own,
 * and whose home declares both. Core knows nothing about it.
 */
import { existsSync, lstatSync, mkdirSync, readdirSync, readlinkSync, rmSync, symlinkSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { type HomeFile, readHomeFile, sync, type SyncReport } from "arc-object/src/core/sync.ts";
import { openWorld, REPO_ROOT as CORE_ROOT, type World, type WorldOptions } from "arc-object/src/core/world.ts";
import { migrateJudgements } from "./evaluation/judgement.ts";
import { DESK_ROOT } from "./root.ts";

export { CORE_ROOT, DESK_ROOT };

/**
 * One folder holding every key: a link per key to core's `keys/` and to this
 * repository's `keys/`, or to the folders given. A world reads keys from one
 * folder, so the desk makes one. The first folder wins a name both hold.
 */
export function linkKeys(target: string, sources = [join(DESK_ROOT, "keys"), join(CORE_ROOT, "keys")]): string {
	mkdirSync(target, { recursive: true });
	const want = new Map<string, string>();
	for (const source of sources) {
		if (!existsSync(source)) continue;
		for (const name of readdirSync(source)) if (!want.has(name)) want.set(name, join(source, name));
	}
	for (const name of readdirSync(target)) {
		const path = join(target, name);
		const link = lstatSync(path).isSymbolicLink() ? readlinkSync(path) : undefined;
		if (link !== want.get(name)) rmSync(path, { recursive: true, force: true });
	}
	for (const [name, path] of want) if (!existsSync(join(target, name))) symlinkSync(path, join(target, name));
	return target;
}

/** A world over the desk: root here, data under `data/` unless told otherwise, keys from both repositories. */
export function openDesk(options: WorldOptions & { keys?: string[] } = {}): World {
	const root = options.root ?? DESK_ROOT;
	const dataDir = resolve(options.dataDir ?? process.env.ARC_DATA_DIR ?? join(root, "data"));
	const keysDir = options.keysDir ?? process.env.ARC_KEYS_DIR ?? linkKeys(join(dataDir, "keys"), options.keys);
	return openWorld({ ...options, root, dataDir, keysDir });
}

function absolute(file: HomeFile, base: string): HomeFile {
	const backings = Object.fromEntries(Object.entries(file.backings ?? {}).map(([id, b]) =>
		[id, b.location.startsWith("~") || isAbsolute(b.location) ? b : { ...b, location: join(base, b.location) }]));
	return { ...file, backings };
}

/** Core's declarations, its locations made absolute, then the desk's own. */
export function deskHome(): HomeFile {
	const core = absolute(readHomeFile(join(CORE_ROOT, "home.json")), CORE_ROOT);
	const desk = readHomeFile(join(DESK_ROOT, "home.json"));
	return {
		backings: { ...core.backings, ...desk.backings },
		keys: { ...core.keys, ...desk.keys },
		populations: { ...core.populations, ...desk.populations },
	};
}

/** `sync` for the desk: both homes (or the file given), then saved judgements become arcs. */
export function syncDesk(world: World, file?: string): SyncReport {
	const report = sync(world, file ?? deskHome());
	migrateJudgements(world);
	report.arcs = world.home.count();
	return report;
}
