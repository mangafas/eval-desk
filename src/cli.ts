/**
 * The arc CLI over the desk: core's commands (sync, get, ask, ui) on a world
 * that holds core's keys and the desk's, plus
 *
 * arc run <evaluation> <id...> [--max-sessions N] [--max-input-tokens N] [--max-cost-usd N]
 * arc run '<command-json>'               offline evaluate, resume, cancel, review or rescore
 */
import { join } from "node:path";
import { main } from "arc-object/src/cli.ts";
import { closeWorld } from "arc-object/src/core/world.ts";
import { runLocal } from "./run.ts";
import { DESK_ROOT, openDesk, syncDesk } from "./world.ts";

const ui = {
	dir: join(DESK_ROOT, "src/ui"),
	scripts: ["views.js", "workspace.js", "desk.js"],
	styles: ["desk.css"],
	post: { "/api/run": runLocal },
	command: "bin/arc",
};

async function run(rest: string[]): Promise<number> {
	const world = openDesk();
	try {
		if (rest.length !== 1 || !rest[0].startsWith("{")) {
			const { runArgs } = await import("./evaluation/offline.ts");
			console.log(JSON.stringify(await runArgs(world, rest), null, 2));
		} else console.log(JSON.stringify(await runLocal(world, JSON.parse(rest[0])), null, 2));
		return 0;
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		return 2;
	} finally {
		closeWorld(world);
	}
}

const [command, ...rest] = process.argv.slice(2);
process.exitCode = command === "run"
	? await run(rest)
	: await main(process.argv.slice(2), { open: () => openDesk(), sync: syncDesk, ui });
