import {readFileSync} from "node:fs";
import {analyze, simulate} from "./schedule.mjs";

const [file, command, id, seconds, ...rest] = process.argv.slice(2);
try {
  if (!file || (command !== undefined &&
      (command !== "--delay" || !id || !/^\d+$/.test(seconds ?? "") || rest.length)))
    throw new Error("usage: node cli.mjs pipeline.json [--delay TASK SECONDS]");
  const tasks = JSON.parse(readFileSync(file, "utf8"));
  const result = command ? simulate(tasks, id, Number(seconds)) : analyze(tasks);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
