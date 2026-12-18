import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { transform } from "@vela/compiler";
import { describe, expect, it } from "vitest";
import {
  runAdd,
  runAudit,
  runBuildRegistry,
  runCompileFile,
  runCreateLib,
  runDiff,
  runDoctor,
  runInit,
  runTheme,
  runUpdate,
  runValidateSchema,
} from "../src/index.ts";

describe("@vela/shadcn-cli", () => {
  it("initializes project, compiles all built-in shadcn components to Vela TSX, and validates with @vela/compiler", async () => {
    const dir = mkdtempSync(join(tmpdir(), "vela-shadcn-cli-"));
    try {
      const initRes = runInit(dir);
      expect(initRes.createdFiles.length).toBe(3);
      expect(existsSync(join(dir, "components.json"))).toBe(true);
      expect(existsSync(join(dir, "src/styles/app.css"))).toBe(true);
      expect(existsSync(join(dir, "src/lib/utils.ts"))).toBe(true);

      const addRes = await runAdd(
        dir,
        ["button", "badge", "card", "input", "dialog", "tabs", "accordion", "select"],
        {
          validateWithVela(code, filename) {
            transform(code, { target: "client", filename, dev: false });
            transform(code, { target: "server", filename, dev: false });
          },
        },
      );
      expect(addRes.writtenFiles.length).toBe(8);

      const btn = readFileSync(join(dir, "src/components/ui/button.tsx"), "utf8");
      expect(btn).toContain('from "@vela/shadcn-runtime"');
      expect(btn).not.toContain("className=");

      const customSrc = join(dir, "custom.tsx");
      writeFileSync(
        customSrc,
        'import { useState } from "react"; export function Counter() { const [n, setN] = useState(1); return <button className="px-2" onClick={() => setN(n + 1)}>{n}</button>; }',
      );
      const compiledOut = join(dir, "custom.vela.tsx");
      runCompileFile(customSrc, compiledOut);
      expect(readFileSync(compiledOut, "utf8")).toContain("n.set(n() + 1)");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("scaffolds a new Vela UI component library, validates its adapter schema, and builds a static registry", async () => {
    const dir = mkdtempSync(join(tmpdir(), "vela-ui-lib-"));
    try {
      const lib = runCreateLib(dir, { name: "@acme/vela-ui" });
      expect(lib.packageName).toBe("@acme/vela-ui");
      expect(existsSync(join(dir, "package.json"))).toBe(true);
      expect(existsSync(join(dir, "adapter.schema.json"))).toBe(true);
      expect(existsSync(join(dir, "src/components/button.tsx"))).toBe(true);

      const schema = runValidateSchema(join(dir, "adapter.schema.json"));
      expect(schema.name).toBe("@acme/vela-ui-adapter");
      expect(schema.runtimePackage).toBe("@acme/vela-ui");

      const reg = runBuildRegistry(dir);
      expect(reg.items.map((i) => i.name)).toEqual(["button"]);
      expect(existsSync(join(dir, "dist/registry/button.json"))).toBe(true);
      expect(existsSync(join(dir, "dist/registry/index.json"))).toBe(true);

      const cssPath = runTheme(dir, "rose");
      expect(readFileSync(cssPath, "utf8")).toContain("oklch(0.586 0.222 17.585)");
      expect(readFileSync(cssPath, "utf8")).toContain("@starting-style");

      runInit(dir, { force: true });
      await runAdd(dir, ["button"]);
      const diffClean = await runDiff(dir, ["button"]);
      expect(diffClean[0]?.status).toBe("unchanged");
      writeFileSync(join(dir, "src/components/ui/button.tsx"), "// modified\n");
      const diffModified = await runDiff(dir, ["button"]);
      expect(diffModified[0]?.status).toBe("modified");
      await runUpdate(dir, ["button"]);
      const diffRestored = await runDiff(dir, ["button"]);
      expect(diffRestored[0]?.status).toBe("unchanged");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("runs doctor and audit to detect uncompiled React imports and confirm Rust backend", async () => {
    const dir = mkdtempSync(join(tmpdir(), "vela-doctor-"));
    try {
      runInit(dir);
      await runAdd(dir, ["button"]);
      const cleanDoctor = runDoctor(dir);
      expect(cleanDoctor.ok).toBe(true);
      expect(cleanDoctor.hasComponentsJson).toBe(true);
      expect(cleanDoctor.rustBackend).toBe("native");
      expect(cleanDoctor.audit.clean).toBe(true);

      writeFileSync(
        join(dir, "src/components/ui/raw.tsx"),
        'import { useState } from "react";\nexport const Raw = () => <div />;\n',
      );
      const dirtyAudit = runAudit(dir);
      expect(dirtyAudit.clean).toBe(false);
      expect(dirtyAudit.issues[0]?.specifier).toBe("react");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
