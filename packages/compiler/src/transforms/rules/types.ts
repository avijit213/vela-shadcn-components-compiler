import ts from "typescript";
import { handled, type NodeTransformRule, UNHANDLED } from "../pipeline.ts";
import { lowerHeritageType, lowerTypeReference } from "../types-lower.ts";

/**
 * Lowers React component prop types (`React.ComponentProps`, `React.HTMLAttributes`,
 * `React.ReactNode`, `React.ElementRef`) in heritage clauses and type references.
 */
export const typesRule: NodeTransformRule = (node, ctx) => {
  if (ts.isExpressionWithTypeArguments(node)) {
    const lowered = lowerHeritageType(ctx.factory, node, ctx.plan, ctx.adapter);
    if (lowered) return handled(lowered);
  }

  if (ts.isTypeReferenceNode(node)) {
    const lowered = lowerTypeReference(ctx.factory, node, ctx.plan, ctx.adapter);
    if (lowered) return handled(lowered);
  }

  return UNHANDLED;
};
