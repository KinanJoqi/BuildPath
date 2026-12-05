import {analyze} from "../schedule.mjs";
import {Heap} from "./heap.mjs";

const byId = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);

export function plan(tasks, config) {
  const ideal = analyze(tasks);
  if (!object(config) || !object(config.pools) || !object(config.assignment))
    throw new Error("expected pools and assignment objects");
  const jobs = new Map(tasks.map(t => [t.id, {...t, children: [], remaining: t.needs.length, readyAt: 0}]));
  const priority = (a, b) => b.rank - a.rank || byId(a.id, b.id);
  const pools = new Map();
  for (const [name, slots] of Object.entries(config.pools)) {
    if (!name.trim() || !Number.isSafeInteger(slots) || slots < 1)
      throw new Error("pool capacities must be positive integers");
    pools.set(name, {name, slots, busy: 0, work: 0, ready: new Heap(priority)});
  }
  if (Object.keys(config.assignment).some(id => !jobs.has(id))) throw new Error("assignment contains unknown task");
  for (const job of jobs.values()) {
    const name = Object.hasOwn(config.assignment, job.id) ? config.assignment[job.id] : undefined;
    if (!pools.has(name)) throw new Error("missing or unknown runner pool for " + job.id);
    job.pool = pools.get(name);
    job.pool.work += job.seconds;
    if (!Number.isSafeInteger(job.pool.work)) throw new Error("pool work exceeds exact integer range");
    for (const parent of job.needs) jobs.get(parent).children.push(job);
  }

  // Longest remaining dependency chain is a deterministic scheduling priority.
  for (const row of [...ideal.tasks].reverse()) {
    const job = jobs.get(row.id);
    job.rank = job.seconds + job.children.reduce((m, child) => Math.max(m, child.rank), 0);
  }
  const dirty = new Set();
  for (const job of jobs.values()) {
    if (job.remaining === 0) {
      job.pool.ready.push(job);
      dirty.add(job.pool);
    }
  }
  const running = new Heap((a, b) => a.finish - b.finish || byId(a.id, b.id));
  const result = [];
  let now = 0;
  while (dirty.size || running.size) {
    for (const pool of dirty) {
      while (pool.busy < pool.slots && pool.ready.size) {
        const job = pool.ready.pop();
        job.finish = now + job.seconds;
        if (!Number.isSafeInteger(job.finish)) throw new Error("schedule exceeds exact integer range");
        pool.busy++;
        running.push(job);
        result.push({id: job.id, pool: pool.name, ready: job.readyAt, start: now,
          finish: job.finish, queueSeconds: now - job.readyAt});
      }
    }
    dirty.clear();
    if (!running.size) break;
    now = running.peek().finish;
    // Release every simultaneous finish before selecting jobs for this timestamp.
    while (running.size && running.peek().finish === now) {
      const done = running.pop();
      done.pool.busy--;
      dirty.add(done.pool);
      for (const child of done.children) {
        child.readyAt = now;
        if (--child.remaining === 0) {
          child.pool.ready.push(child);
          dirty.add(child.pool);
        }
      }
    }
  }
  let lowerBound = ideal.duration;
  const usage = Array.from(pools.values(), pool => {
    lowerBound = Math.max(lowerBound, Math.ceil(pool.work / pool.slots));
    return {name: pool.name, slots: pool.slots, busySeconds: pool.work,
      utilization: pool.work / now / pool.slots};
  });
  return {duration: now, unlimitedDuration: ideal.duration, lowerBound, pools: usage, tasks: result};
}
