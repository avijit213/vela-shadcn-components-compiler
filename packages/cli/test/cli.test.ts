import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { transform } from "@vela/compiler";
import { describe, expect, it } from "vitest";
import { runAdd, runCompileFile, runInit } from "../src/index.ts";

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
});
