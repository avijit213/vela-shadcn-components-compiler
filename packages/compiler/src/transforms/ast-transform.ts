import ts from "typescript";
import type { CompileDiagnostic } from "../types.ts";
import { lowerHookOrSetterCall, scanStateHooks, unwrapForwardRef } from "./hooks-lower.ts";
import { collectImportRewrite, type ImportRewritePlan, resolveRadixMemberName } from "./imports.ts";
import { JSX_ATTR_RENAMES } from "./maps.ts";
import { lowerHeritageType, lowerTypeReference } from "./types-lower.ts";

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
 * Transforms a React/shadcn TypeScript/JSX AST into idiomatic Vela TSX.
 */
export function transformShadcnSource(
  sourceText: string,
  filename: string,
  runtimeImport: string,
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
      for (const el of bindings.elements) named.push(el.name.text);
    } else if (bindings && ts.isNamespaceImport(bindings)) {
      nsAlias = bindings.name.text;
    }
    collectImportRewrite(stmt.moduleSpecifier.text, named, nsAlias, plan);
  }

  const { stateBindings, setterToState } = scanStateHooks(sourceFile);
  const convertedHooks: string[] = [];

  const transformer: ts.TransformerFactory<ts.SourceFile> = (context) => {
    const f = context.factory;

    const mapTagName = (tagName: ts.JsxTagNameExpression): ts.JsxTagNameExpression => {
      if (ts.isIdentifier(tagName)) {
        const renamed = plan.lucideRenames.get(tagName.text);
        if (renamed) return f.createIdentifier(renamed);
      }
      if (ts.isPropertyAccessExpression(tagName) && ts.isIdentifier(tagName.expression)) {
        const spec = plan.radixAliases.get(tagName.expression.text);
        if (spec) {
          const resolved = resolveRadixMemberName(spec, tagName.name.text);
          if (!resolved.isIntrinsic) plan.runtimeImports.add(resolved.symbol);
          return f.createIdentifier(resolved.symbol);
        }
      }
      return tagName;
    };

    const visit = (node: ts.Node): ts.Node | undefined => {
      if (
        ts.isExpressionStatement(node) &&
        ts.isStringLiteral(node.expression) &&
        (node.expression.text === "use client" || node.expression.text === "use server")
      ) {
        return undefined;
      }

      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        if (plan.rewrittenSpecifiers.includes(node.moduleSpecifier.text)) return undefined;
      }

      if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        const spec = node.moduleSpecifier.text;
        if (
          spec.startsWith("@radix-ui/react-") ||
          spec.startsWith("@base-ui/react") ||
          spec === "lucide-react"
        ) {
          plan.rewrittenSpecifiers.push(spec);
          return f.updateExportDeclaration(
            node,
            node.modifiers,
            node.isTypeOnly,
            node.exportClause,
            f.createStringLiteral(runtimeImport),
            node.attributes,
          );
        }
      }

      if (ts.isExpressionWithTypeArguments(node)) {
        const lowered = lowerHeritageType(f, node, plan);
        if (lowered) return lowered;
      }

      if (ts.isTypeReferenceNode(node)) {
        const lowered = lowerTypeReference(f, node, plan);
        if (lowered) return lowered;
      }

      if (ts.isVariableStatement(node) && node.declarationList.declarations.length === 1) {
        const decl = node.declarationList.declarations[0];
        if (
          decl &&
          ts.isArrayBindingPattern(decl.name) &&
          decl.initializer &&
          ts.isCallExpression(decl.initializer)
        ) {
          const first = decl.name.elements[0];
          if (
            first &&
            ts.isBindingElement(first) &&
            ts.isIdentifier(first.name) &&
            stateBindings.has(first.name.text)
          ) {
            convertedHooks.push("useState->signal");
            plan.velaImports.add("signal");
            const visitedArgs = decl.initializer.arguments.map(
              (a) => ts.visitNode(a, visit) as ts.Expression,
            );
            return f.createVariableStatement(
              node.modifiers,
              f.createVariableDeclarationList(
                [
                  f.createVariableDeclaration(
                    f.createIdentifier(first.name.text),
                    undefined,
                    undefined,
                    f.createCallExpression(
                      f.createIdentifier("signal"),
                      decl.initializer.typeArguments,
                      visitedArgs,
                    ),
                  ),
                ],
                ts.NodeFlags.Const,
              ),
            );
          }
        }
      }

      if (
        ts.isConditionalExpression(node) &&
        ts.isIdentifier(node.whenTrue) &&
        node.whenTrue.text === "Slot" &&
        ts.isStringLiteral(node.whenFalse)
      ) {
        plan.runtimeImports.add("Primitive");
        return f.updateConditionalExpression(
          node,
          ts.visitNode(node.condition, visit) as ts.Expression,
          node.questionToken,
          node.whenTrue,
          node.colonToken,
          f.createPropertyAccessExpression(
            f.createIdentifier("Primitive"),
            f.createIdentifier(node.whenFalse.text),
          ),
        );
      }

      if (ts.isCallExpression(node)) {
        const unwrapped = unwrapForwardRef(f, node, visit);
        if (unwrapped) return unwrapped;
        const loweredCall = lowerHookOrSetterCall(f, node, setterToState, plan, convertedHooks, visit);
        if (loweredCall) return loweredCall;
      }

      if (
        ts.isPropertyAccessExpression(node) &&
        ts.isIdentifier(node.expression) &&
        plan.radixAliases.has(node.expression.text)
      ) {
        const spec = plan.radixAliases.get(node.expression.text);
        if (spec) {
          const resolved = resolveRadixMemberName(spec, node.name.text);
          if (!resolved.isIntrinsic) plan.runtimeImports.add(resolved.symbol);
          return f.createIdentifier(resolved.symbol);
        }
      }

      if (ts.isIdentifier(node) && stateBindings.has(node.text)) {
        const p = node.parent;
        const isDeclName =
          (ts.isVariableDeclaration(p) && p.name === node) ||
          (ts.isBindingElement(p) && p.name === node) ||
          (ts.isPropertyAccessExpression(p) && p.name === node) ||
          (ts.isJsxAttribute(p) && p.name === node) ||
          (ts.isPropertyAssignment(p) && p.name === node);
        if (!isDeclName) return f.createCallExpression(f.createIdentifier(node.text), undefined, []);
      }

      if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name)) {
        const renamed = JSX_ATTR_RENAMES[node.name.text];
        if (renamed) {
          const nextInit = node.initializer
            ? (ts.visitNode(node.initializer, visit) as ts.JsxAttributeValue)
            : undefined;
          return f.createJsxAttribute(f.createIdentifier(renamed), nextInit);
        }
      }

      if (ts.isJsxOpeningElement(node)) {
        return f.updateJsxOpeningElement(
          node,
          mapTagName(node.tagName),
          node.typeArguments,
          ts.visitNode(node.attributes, visit) as ts.JsxAttributes,
        );
      }
      if (ts.isJsxSelfClosingElement(node)) {
        return f.updateJsxSelfClosingElement(
          node,
          mapTagName(node.tagName),
          node.typeArguments,
          ts.visitNode(node.attributes, visit) as ts.JsxAttributes,
        );
      }
      if (ts.isJsxClosingElement(node)) {
        return f.updateJsxClosingElement(node, mapTagName(node.tagName));
      }

      return ts.visitEachChild(node, visit, context);
    };

    return (sf) => {
      const statements: ts.Statement[] = [];
      for (const stmt of sf.statements) {
        const visited = visit(stmt);
        if (visited !== undefined) statements.push(visited as ts.Statement);
      }
      return f.updateSourceFile(sf, statements);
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
