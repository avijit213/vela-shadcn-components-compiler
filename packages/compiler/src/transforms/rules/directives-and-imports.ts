import ts from "typescript";
import { handled, type NodeTransformRule, UNHANDLED } from "../pipeline.ts";

/**
 * Strips React directives (`"use client"`, `"use server"`), removes rewritten imports,
 * and updates `@radix-ui` / `@base-ui` / `lucide-react` re-exports to `@vela/shadcn-runtime`.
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
    if (
      spec.startsWith("@radix-ui/react-") ||
      spec.startsWith("@base-ui/react") ||
      spec === "lucide-react"
    ) {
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
