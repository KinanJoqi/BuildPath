import assert from "node:assert/strict";
import test from "node:test";
import {analyze, simulate} from "../schedule.mjs";

const task = (id, seconds, ...needs) => ({id, seconds, needs});

test("parallel branches join at the longest prerequisite", () => {
  const tasks = [task("end", 2, "a", "b"), task("b", 3), task("a", 9)];
  const result = analyze(tasks);
  assert.equal(result.duration, 11);
  assert.equal(result.tasks.find(t => t.id === "b").slack, 6);
  assert.deepEqual(result.criticalEdges, [["a", "end"]]);
  assert.equal(simulate(tasks, "b", 5).delta, 0);
  assert.equal(simulate(tasks, "b", 8).delta, 2);
});

test("all equal-length critical branches are retained", () => {
  const result = analyze([task("a", 5), task("b", 5), task("join", 1, "b", "a")]);
  assert.deepEqual(result.criticalEdges, [["a", "join"], ["b", "join"]]);
});

test("disconnected terminals share the overall deadline", () => {
  const result = analyze([task("a", 8), task("__proto__", 3)]);
  assert.equal(result.tasks[1].slack, 5);
});

test("malformed graphs and unsafe sums are rejected", () => {
  for (const input of [[], [task("a", 0)], [task("a", 1, "b")], [task("a", 1, "a")],
    [task("a", 1), task("a", 2)], [task("a", 1), task("b", 2, "a", "a")],
    [task("a", Number.MAX_SAFE_INTEGER), task("b", 1, "a")]]) {
    assert.throws(() => analyze(input));
  }
});

test("deep dependency chains use iterative passes", () => {
  const tasks = Array.from({length: 10000}, (_, i) => task(String(i), 1, ...(i ? [String(i - 1)] : [])));
  assert.equal(analyze(tasks).duration, tasks.length);
});
