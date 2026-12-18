import type { AdapterSchema } from "@vela/shadcn-schema";
import ts from "typescript";
import type { CompileDiagnostic } from "../types.ts";
import { scanStateHooks } from "./hooks-lower.ts";
import { collectImportRewrite, type ImportRewritePlan } from "./imports.ts";
import { runRulePipeline, type TransformContext } from "./pipeline.ts";
import { directivesAndImportsRule } from "./rules/directives-and-imports.ts";
import { hooksAndStateRule } from "./rules/hooks-and-state.ts";
import { jsxAndPrimitivesRule } from "./rules/jsx-and-primitives.ts";
import { typesRule } from "./rules/types.ts";

const DEFAULT_RULES = [
  directivesAndImportsRule,
  typesRule,
  hooksAndStateRule,
  jsxAndPrimitivesRule,
] as const;

function buildImportHeader(plan: ImportRewritePlan, runtimeImport: string): string {
  const lines: string[] = [];
  if (plan.velaImports.size > 0 || plan.velaTypeImports.size > 0) {
    const parts = [
      ...[...plan.velaTypeImports].sort().map((t) => `type ${t}`),
      ...[...plan.velaImports].sort(),
    ];
    lines.push(`import { ${parts.join(", ")} } from "vela";`);
  }
  if (plan.velaUiImports.size > 0) {
    lines.push(`import { ${[...plan.velaUiImports].sort().join(", ")} } from "vela/ui";`);
  }
  if (plan.runtimeImports.size > 0 || plan.runtimeTypeImports.size > 0) {
    const parts = [
      ...[...plan.runtimeTypeImports].sort().map((t) => `type ${t}`),
      ...[...plan.runtimeImports].sort(),
    ];
    lines.push(`import { ${parts.join(", ")} } from ${JSON.stringify(runtimeImport)};`);
  }
  return lines.join("\n");
}

/**
 * Transforms a React/shadcn TypeScript/JSX AST into idiomatic Vela TSX using the provided {@link AdapterSchema}.
 */
export function transformShadcnSource(
  sourceText: string,
  filename: string,
  runtimeImport: string,
  adapter: AdapterSchema,
): {
  readonly code: string;
  readonly diagnostics: readonly CompileDiagnostic[];
  readonly convertedHooks: readonly string[];
  readonly rewrittenImports: readonly string[];
} {
  const sourceFile = ts.createSourceFile(
    filename,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const plan: ImportRewritePlan = {
    velaImports: new Set<string>(),
    velaTypeImports: new Set<string>(),
    velaUiImports: new Set<string>(),
    runtimeImports: new Set<string>(),
    runtimeTypeImports: new Set<string>(),
    passthroughImports: [],
    rewrittenSpecifiers: [],
    diagnostics: [],
    lucideRenames: new Map<string, string>(),
    radixAliases: new Map<string, string>(),
  };

  for (const stmt of sourceFile.statements) {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const named: string[] = [];
    let nsAlias: string | null = null;
    const bindings = stmt.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) {
      for (const el of bindings.elements) {
        if (el.propertyName) {
          named.push(el.propertyName.text);
          if (stmt.moduleSpecifier.text in adapter.imports.namespacePackages) {
            plan.radixAliases.set(el.name.text, stmt.moduleSpecifier.text);
          }
        } else {
          named.push(el.name.text);
        }
      }
    } else if (bindings && ts.isNamespaceImport(bindings)) {
      nsAlias = bindings.name.text;
    }
    collectImportRewrite(stmt.moduleSpecifier.text, named, nsAlias, plan, adapter);
  }

  const { stateBindings, setterToState } = scanStateHooks(sourceFile);
  const convertedHooks: string[] = [];

  const transformer: ts.TransformerFactory<ts.SourceFile> = (context) => {
    const visit = (node: ts.Node): ts.Node | undefined => {
      const ctx: TransformContext = {
        factory: context.factory,
        adapter,
        plan,
        runtimeImport,
        stateBindings,
        setterToState,
        convertedHooks,
        visit,
      };
      const result = runRulePipeline(node, ctx, DEFAULT_RULES);
      if (result.handled) return result.node;
      return ts.visitEachChild(node, visit, context);
    };

    return (sf) => {
      const statements: ts.Statement[] = [];
      for (const stmt of sf.statements) {
        const visited = visit(stmt);
        if (visited !== undefined) statements.push(visited as ts.Statement);
      }
      return context.factory.updateSourceFile(sf, statements);
    };
  };

  const transformed = ts.transform(sourceFile, [transformer]);
  const bodyCode = ts
    .createPrinter({ newLine: ts.NewLineKind.LineFeed })
    .printFile(transformed.transformed[0] ?? sourceFile)
    .trim();
  transformed.dispose();

  const header = buildImportHeader(plan, runtimeImport);
  const finalCode = header.length > 0 ? `${header}\n\n${bodyCode}\n` : `${bodyCode}\n`;

  return {
    code: finalCode,
    diagnostics: plan.diagnostics,
    convertedHooks: [...new Set(convertedHooks)],
    rewrittenImports: [...new Set(plan.rewrittenSpecifiers)],
  };
}
