/**
 * The fetch rate, counted from receipts.
 *
 * A task's agent "fetched first" when, in its conversation, it asked some key
 * for `source` or `markdown` before its first ask that answered the task. The
 * fetch rate is the share of tasks where it did.
 *
 * Which asks answer a task is part of the task: `answeredBy` names the keys
 * whose successful ask is the answer (opening the worst case is an
 * `observation` ask, grading is a `score` ask). A task with no such ask is
 * unanswered; it counts as fetched when it fetched at all.
 *
 * Everything is read from the conversation arc: `asked` lists its receipts and
 * each receipt says which arc and key it asked and how it ended. Receipts are
 * ordered by when they were appended, because `asked` lists them by id.
 */
import { ask } from "arc-object/src/core/ask.ts";
import type { World } from "arc-object/src/core/world.ts";

export const FETCH_KEYS = ["source", "markdown"] as const;

export interface Task {
	id: string;
	prompt: string;
	/** Keys whose successful ask answers the task. */
	answeredBy: string[];
}

export interface Asked {
	receipt: string;
	arc: string;
	key: string;
	status: string;
}

export interface TaskCount {
	task: string;
	conversation: string;
	fetched: boolean;
	answered: boolean;
	/** The `source` and `markdown` asks before the answer (all of them when unanswered), as `arc key`. */
	fetches: string[];
	/** The first answering ask, as `arc key`. */
	answer: string | null;
	asked: Asked[];
}

/** Every ask made in one conversation, oldest first. */
export function askedIn(world: World, conversation: string): Asked[] {
	const answer = ask(world, conversation, "asked");
	if (answer.status !== "ok" && answer.status !== "empty") throw new Error(`cannot read asked on ${conversation}: ${answer.status}`);
	const ids = (answer.value ?? []) as string[];
	const order = world.receipts.db.prepare("select seq from receipts where id = ?");
	return ids
		.map((id) => {
			const r = world.receipts.get(id);
			if (!r) throw new Error(`asked lists ${id}, which has no receipt`);
			return { seq: Number(order.get(id)!.seq), row: { receipt: id, arc: r.arc, key: r.key, status: r.status } };
		})
		.sort((a, b) => a.seq - b.seq)
		.map(({ row }) => row);
}

/** One task's count: did the conversation fetch `source` or `markdown` before it answered? */
export function countTask(world: World, task: Pick<Task, "id" | "answeredBy">, conversation: string): TaskCount {
	const asked = askedIn(world, conversation);
	const at = asked.findIndex((a) => task.answeredBy.includes(a.key) && a.status === "ok");
	const before = at < 0 ? asked : asked.slice(0, at);
	const fetches = before.filter((a) => (FETCH_KEYS as readonly string[]).includes(a.key)).map((a) => `${a.arc} ${a.key}`);
	return {
		task: task.id,
		conversation,
		fetched: fetches.length > 0,
		answered: at >= 0,
		fetches,
		answer: at < 0 ? null : `${asked[at].arc} ${asked[at].key}`,
		asked,
	};
}

/** The rate over a set of counted tasks. Null with no tasks. */
export function fetchRate(counts: readonly TaskCount[]) {
	const fetched = counts.filter((c) => c.fetched).length;
	return {
		tasks: counts.length,
		fetched,
		answered: counts.filter((c) => c.answered).length,
		rate: counts.length ? fetched / counts.length : null,
	};
}
