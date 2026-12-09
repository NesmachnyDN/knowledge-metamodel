import { readFileSync } from "node:fs";

export function fixture(name) {
  return JSON.parse(
    readFileSync(new URL(`./fixtures/p1-core/${name}.json`, import.meta.url), "utf8"),
  );
}

// The already-frozen RFC 6902 vectors use only these operations and pointer tokens.
export function mutate(base, changes = []) {
  const data = structuredClone(base);
  for (const { op, path, value } of changes) {
    const pointer = path
      .slice(1)
      .split("/")
      .map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"));
    const key = pointer.pop();
    const node = pointer.reduce((target, field) => target[field], data);
    if (op === "add" && key === "-") node.push(value);
    else if (op === "remove") delete node[key];
    else if (op === "add" || op === "replace") node[key] = structuredClone(value);
    else throw new Error(`Unexpected fixture operation: ${op}`);
  }
  return data;
}
