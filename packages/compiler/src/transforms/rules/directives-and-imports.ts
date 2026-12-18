import ts from "typescript";
import { handled, type NodeTransformRule, UNHANDLED } from "../pipeline.ts";

/**
 * Strips React directives (`"use client"`, `"use server"`), removes rewritten imports,
 * and updates namespace/icon re-exports to `ctx.runtimeImport`.
 */
export const directivesAndImportsRule: NodeTransformRule = (node, ctx) => {
  if (
    ts.isExpressionStatement(node) &&
    ts.isStringLiteral(node.expression) &&
    (node.expression.text === "use client" || node.expression.text === "use server")
  ) {
    return handled(undefined);
  }

  if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
    if (ctx.plan.rewrittenSpecifiers.includes(node.moduleSpecifier.text)) {
      return handled(undefined);
    }
  }

  if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
    const spec = node.moduleSpecifier.text;
    const { imports } = ctx.adapter;
    const isAdapterPkg =
      spec in imports.namespacePackages ||
      imports.namespacePrefixes.some((p) => spec.startsWith(p)) ||
      spec in imports.iconPackages;
    if (isAdapterPkg) {
      ctx.plan.rewrittenSpecifiers.push(spec);
      return handled(
        ctx.factory.updateExportDeclaration(
          node,
          node.modifiers,
          node.isTypeOnly,
          node.exportClause,
          ctx.factory.createStringLiteral(ctx.runtimeImport),
          node.attributes,
        ),
      );
    }
  }

  return UNHANDLED;
};
