#!/usr/bin/env node
import { resolve } from "node:path";
import { runAdd, runCompileFile, runInit } from "../dist/index.mjs";

const [, , command, ...rest] = process.argv;
const force = rest.includes("--force");
const registryIdx = rest.indexOf("--registry");
const registryUrl = registryIdx >= 0 ? rest[registryIdx + 1] : undefined;
const args = rest.filter((a, i) => !a.startsWith("--") && (registryIdx < 0 || i !== registryIdx + 1));

async function main() {
  const cwd = resolve(process.cwd());
  if (command === "init") {
    const res = runInit(cwd, { force });
    console.log(`✓ Initialized vela-shadcn (${res.createdFiles.length} file(s) written)`);
    return;
  }
  if (command === "add") {
    if (args.length === 0) {
      console.error("Usage: vela-shadcn add <component...> [--registry <url>] [--force]");
      process.exit(1);
    }
    const res = await runAdd(cwd, args, { force, registryUrl });
    console.log(`✓ Added ${res.components.join(", ")} (${res.writtenFiles.length} file(s) compiled)`);
    return;
  }
  if (command === "compile") {
    const [input, output] = args;
    if (!input) {
      console.error("Usage: vela-shadcn compile <input.tsx> [output.tsx]");
      process.exit(1);
    }
    const code = runCompileFile(input, output);
    if (!output) console.log(code);
    else console.log(`✓ Compiled ${input} -> ${output}`);
    return;
  }
  console.log("Usage: vela-shadcn <init|add|compile> [options]");
}

await main();
