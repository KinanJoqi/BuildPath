import {readFileSync} from "node:fs";
import {plan} from "./lib/capacity.mjs";
import {html} from "./lib/report.mjs";

try {
  const [tasksPath, poolsPath, mode, ...rest] = process.argv.slice(2);
  if (!tasksPath || !poolsPath || rest.length || (mode !== undefined && mode !== "--html"))
    throw new Error("usage: node capacity.mjs TASKS.json POOLS.json [--html]");
  const load = path => JSON.parse(readFileSync(path, "utf8"));
  const schedule = plan(load(tasksPath), load(poolsPath));
  console.log(mode ? html(schedule) : JSON.stringify(schedule, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
