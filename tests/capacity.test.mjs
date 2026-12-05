import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {plan} from "../lib/capacity.mjs";
import {html} from "../lib/report.mjs";
import {Heap} from "../lib/heap.mjs";

const t = (id, seconds, ...needs) => ({id, seconds, needs});
const one = (tasks, count = 1) => ({pools: {r: count}, assignment: Object.fromEntries(tasks.map(x => [x.id, "r"]))});

test("capacity bounds, dependency order and resource contention", () => {
  const tasks = [t("a", 5), t("b", 4), t("c", 2, "a", "b")];
  const result = plan(tasks, one(tasks));
  assert.equal(result.duration, 11);
  assert.equal(result.unlimitedDuration, 7);
  assert.equal(result.tasks.find(x => x.id === "b").queueSeconds, 5);
  assert.equal(plan(tasks, one(tasks, 2)).duration, 7);
});

test("process all simultaneous completions before ranking", () => {
  const tasks = [t("a", 3), t("b", 3), t("small", 1, "a"), t("large", 5, "a", "b")];
  const result = plan(tasks, {pools:{p:2,q:1},assignment:{a:"p",b:"p",small:"q",large:"q"}});
  assert.equal(result.tasks.find(x => x.id === "large").start, 3);
});

test("example respects each capacity for the entire schedule", () => {
  const load = path => JSON.parse(readFileSync(path, "utf8"));
  const tasks = load("examples/release.json"), config = load("examples/pools.json");
  const result = plan(tasks, config);
  for (const task of result.tasks) {
    const active = result.tasks.filter(x => x.pool === task.pool && x.start <= task.start && task.start < x.finish);
    assert.ok(active.length <= config.pools[task.pool]);
    const needs = tasks.find(x => x.id === task.id).needs;
    for (const parent of needs) assert.ok(result.tasks.find(x => x.id === parent).finish <= task.start);
  }
  assert.ok(result.lowerBound <= result.duration);
});

test("validation and escaped report", () => {
  const tasks = [t("<task>", 1)];
  assert.throws(() => plan(tasks, {pools:{},assignment:{}}));
  assert.throws(() => plan(tasks, one(tasks, 0)));
  const doc = html(plan(tasks, one(tasks)));
  assert.match(doc, /&lt;task&gt;/);
  assert.ok(!doc.includes("<task>"));
});

test("heap preserves ordering, including equal keys", () => {
  const h = new Heap((a,b) => a-b);
  for (const n of [10,4,8,2,2,7,3]) h.push(n);
  assert.deepEqual(Array.from({length:7}, () => h.pop()), [2,2,3,4,7,8,10]);
  assert.equal(h.pop(), undefined);
});
