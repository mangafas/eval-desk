/**
 * What `arc_run`, `POST /api/run` and `desk run` enter: one command for
 * offline evaluation, resume, cancel, review and rescore. Core's harness
 * offers `arc_run` only when the desk hands it `deskRun`.
 */
import type { Run } from "arc-object/src/harness/extension.ts";
import { openArc, type OpenOptions } from "arc-object/src/harness/open.ts";
import type { World } from "arc-object/src/core/world.ts";
import { judgeAttempt } from "./evaluation/judgement.ts";

/** Whether this home has anything to run: a workbench, or an experiment that takes judgements. */
export function localEnabled(world: World) {
	return Boolean(
		world.home.get("workbench")?.keys.includes("localRun") ||
		world.home.list({ key: "experiment", limit: 1 }).some((arc) => world.home.get(arc)?.keys.includes("judgement")),
	);
}

/** All three clients enter the same command. Only the caller can supply a real provider grant. */
export async function runLocal(world: World, request: unknown) {
	if (!request || typeof request !== "object") throw new Error("Expected a command");
	const input = request as Record<string, unknown>;
	if (input.action === "review" || input.action === "rescore") return judgeAttempt(world, input);
	const { offlineCommand } = await import("./evaluation/offline.ts");
	return offlineCommand(world, input);
}

export type Evaluate = (input: Record<string, unknown>) => Promise<{ id: string; arc: string; state: string }>;

/**
 * The `run` to pass to core's `openArc`. With `evaluate` (an explicit evaluator
 * capability, never given to answering sessions) `action: "evaluate"` goes there.
 * Without it, only a home with something to run gets `arc_run`.
 */
export function deskRun(world: World, evaluate?: Evaluate): Run | undefined {
	if (!evaluate && !localEnabled(world)) return undefined;
	return {
		description: evaluate
			? "Run one authorized evaluation slot. Ask evaluationRun first. Pass an approved schedule input unchanged, or follow the returned command for a single run. May use a real provider."
			: "Only when asked, evaluate offline under a grant, resume, cancel, review or rescore. See judgement and localRun markdown for the input contract.",
		execute: async (input) => evaluate && input.action === "evaluate" ? evaluate(input) : runLocal(world, input) as Promise<{ id: string; arc: string; state: string }>,
	};
}

/** Core's `openArc`, with `arc_run` when this home has something to run. */
export async function openDeskArc(options: Omit<OpenOptions, "run"> & { evaluate?: Evaluate }) {
	const { evaluate, ...rest } = options;
	return openArc({ ...rest, run: deskRun(options.world, evaluate) });
}
