#!/usr/bin/env node
import { resolve } from "node:path";
import {
  runAdd,
  runAudit,
  runBuildRegistry,
  runCompileFile,
  runCreateLib,
  runDiff,
  runDoctor,
  runInit,
  runTestSchema,
  runTheme,
  runUpdate,
  runValidateSchema,
} from "../dist/index.mjs";

const [, , command, ...rest] = process.argv;
const force = rest.includes("--force");
const registryIdx = rest.indexOf("--registry");
const registryUrl = registryIdx >= 0 ? rest[registryIdx + 1] : undefined;
const adapterIdx = rest.indexOf("--adapter");
const adapter = adapterIdx >= 0 ? rest[adapterIdx + 1] : undefined;
const nameIdx = rest.indexOf("--name");
const libName = nameIdx >= 0 ? rest[nameIdx + 1] : undefined;

const skipIndices = new Set();
if (registryIdx >= 0) skipIndices.add(registryIdx + 1);
if (adapterIdx >= 0) skipIndices.add(adapterIdx + 1);
if (nameIdx >= 0) skipIndices.add(nameIdx + 1);

const args = rest.filter((a, i) => !a.startsWith("--") && !skipIndices.has(i));

async function main() {
  const cwd = resolve(process.cwd());
  if (command === "init") {
    const res = runInit(cwd, { force });
    console.log(`✓ Initialized vela-shadcn (${res.createdFiles.length} file(s) written)`);
    return;
  }
  if (command === "add") {
    if (args.length === 0) {
      console.error(
        "Usage: vela-shadcn add <component...> [--adapter <name|path>] [--registry <url>] [--force]",
      );
      process.exit(1);
    }
    const res = await runAdd(cwd, args, { force, registryUrl, adapter });
    console.log(`✓ Added ${res.components.join(", ")} (${res.writtenFiles.length} file(s) compiled)`);
    return;
  }
  if (command === "compile") {
    const [input, output] = args;
    if (!input) {
      console.error("Usage: vela-shadcn compile <input.tsx> [output.tsx] [--adapter <name|path>]");
      process.exit(1);
    }
    const code = runCompileFile(input, output, { adapter });
    if (!output) console.log(code);
    else console.log(`✓ Compiled ${input} -> ${output}`);
    return;
  }
  if (command === "schema") {
    const [sub, target] = args;
    if (!target || (sub !== "validate" && sub !== "test")) {
      console.error("Usage: vela-shadcn schema <validate|test> <preset-or-path>");
      process.exit(1);
    }
    if (sub === "validate") {
      const schema = runValidateSchema(target);
      console.log(
        `✓ Valid AdapterSchema: ${schema.name}@${schema.version} (runtime: ${schema.runtimePackage})`,
      );
      return;
    }
    const report = runTestSchema(target);
    if (report.errors.length > 0) {
      console.error(`✗ Schema test failed:\n${report.errors.join("\n")}`);
      process.exit(1);
    }
    console.log(`✓ Schema test passed for ${report.adapter.name}@${report.adapter.version}`);
    return;
  }
  if (command === "lib") {
    const [sub, target] = args;
    if (sub === "create") {
      if (!target) {
        console.error("Usage: vela-shadcn lib create <dir> [--name <pkg>] [--force]");
        process.exit(1);
      }
      const res = runCreateLib(target, { name: libName, force });
      console.log(`✓ Created Vela UI library "${res.packageName}" (${res.createdFiles.length} file(s))`);
      return;
    }
    if (sub === "build-registry") {
      const res = runBuildRegistry(target ?? cwd);
      console.log(`✓ Built static registry (${res.items.length} component(s) in ${res.outDir})`);
      return;
    }
    console.error("Usage: vela-shadcn lib <create|build-registry> [dir]");
    process.exit(1);
  }
  if (command === "theme") {
    const [preset] = args;
    if (!preset) {
      console.error("Usage: vela-shadcn theme <zinc|slate|rose|blue|emerald>");
      process.exit(1);
    }
    const out = runTheme(cwd, preset);
    console.log(`✓ Applied "${preset}" theme to ${out}`);
    return;
  }
  if (command === "diff") {
    if (args.length === 0) {
      console.error("Usage: vela-shadcn diff <component...>");
      process.exit(1);
    }
    const entries = await runDiff(cwd, args, { registryUrl, adapter });
    for (const e of entries) console.log(`${e.status.padEnd(10)} ${e.path}`);
    return;
  }
  if (command === "update") {
    if (args.length === 0) {
      console.error("Usage: vela-shadcn update <component...>");
      process.exit(1);
    }
    const res = await runUpdate(cwd, args, { registryUrl, adapter });
    console.log(`✓ Updated ${res.components.join(", ")} (${res.writtenFiles.length} file(s))`);
    return;
  }
  if (command === "audit") {
    const report = runAudit(args[0] ?? cwd);
    if (!report.clean) {
      for (const issue of report.issues) {
        console.error(`✗ ${issue.file}:${issue.line} (${issue.specifier}) — ${issue.message}`);
      }
      process.exit(1);
    }
    console.log(`✓ Audit passed (${report.scannedFiles} file(s) scanned, 0 uncompiled React imports)`);
    return;
  }
  if (command === "doctor") {
    const report = runDoctor(args[0] ?? cwd);
    console.log(`• Rust compiler backend: ${report.rustBackend}`);
    console.log(`• components.json: ${report.hasComponentsJson ? "found" : "missing"}`);
    if (!report.ok) {
      for (const issue of report.audit.issues) {
        console.error(`✗ ${issue.file}:${issue.line} (${issue.specifier}) — ${issue.message}`);
      }
      process.exit(1);
    }
    console.log(`✓ Doctor check passed (${report.audit.scannedFiles} file(s) clean)`);
    return;
  }
  console.log("Usage: vela-shadcn <init|add|compile|schema|lib|theme|diff|update|audit|doctor> [options]");
}

await main();
