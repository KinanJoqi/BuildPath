/** Compute CPM timings under unlimited parallel capacity and finish-to-start dependencies. */
export function analyze(input) {
  if (!Array.isArray(input) || input.length === 0) throw new Error("expected a nonempty task array");
  const tasks = new Map();
  for (const task of input) {
    if (!task || typeof task.id !== "string" || !task.id.trim() || tasks.has(task.id))
      throw new Error("task IDs must be unique nonempty strings");
    if (!Number.isSafeInteger(task.seconds) || task.seconds < 1)
      throw new Error(`invalid duration for ${task.id}`);
    if (!Array.isArray(task.needs) || !task.needs.every(id => typeof id === "string")
        || new Set(task.needs).size !== task.needs.length)
      throw new Error(`invalid dependencies for ${task.id}`);
    tasks.set(task.id, {id: task.id, seconds: task.seconds, needs: task.needs,
      children: [], remaining: task.needs.length, start: 0, finish: 0});
  }

  for (const task of tasks.values()) {
    for (const id of task.needs) {
      if (!tasks.has(id)) throw new Error(`unknown dependency ${id} in ${task.id}`);
      tasks.get(id).children.push(task);
    }
  }

  const order = Array.from(tasks.values()).filter(task => task.remaining === 0);
  let duration = 0;
  for (let cursor = 0; cursor < order.length; cursor++) {
    const task = order[cursor];
    task.finish = task.start + task.seconds;
    if (!Number.isSafeInteger(task.finish)) throw new Error("schedule exceeds exact integer range");
    duration = Math.max(duration, task.finish);
    for (const child of task.children) {
      child.start = Math.max(child.start, task.finish);
      if (--child.remaining === 0) order.push(child);
    }
  }
  if (order.length !== tasks.size) {
    const blocked = Array.from(tasks.values()).filter(t => t.remaining).map(t => t.id);
    throw new Error(`cycle blocks scheduling of: ${blocked.join(", ")}`);
  }

  for (let i = order.length - 1; i >= 0; i--) {
    const task = order[i];
    let latestFinish = duration;
    for (const child of task.children) latestFinish = Math.min(latestFinish, child.latestStart);
    task.latestStart = latestFinish - task.seconds;
    task.slack = task.latestStart - task.start;
  }
  const timings = order.map(({id, start, finish, latestStart, slack}) => ({id, start, finish, latestStart, slack}));
  const criticalEdges = [];
  for (const task of order) {
    for (const child of task.children) {
      if (task.slack === 0 && child.slack === 0 && task.finish === child.start)
        criticalEdges.push([task.id, child.id]);
    }
  }
  return {duration, tasks: timings, criticalEdges};
}

export function simulate(tasks, id, extra) {
  if (!Number.isSafeInteger(extra) || extra < 0) throw new Error("delay must be a nonnegative integer");
  const base = analyze(tasks);
  if (!base.tasks.some(task => task.id === id)) throw new Error(`unknown task ${id}`);
  const changed = tasks.map(task => task.id === id ? {...task, seconds: task.seconds + extra} : task);
  const projected = analyze(changed);
  return {baseDuration: base.duration, projectedDuration: projected.duration,
    delta: projected.duration - base.duration, projected};
}
