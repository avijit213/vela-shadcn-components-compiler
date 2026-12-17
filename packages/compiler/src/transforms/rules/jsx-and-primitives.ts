import ts from "typescript";
import { resolveRadixMemberName } from "../imports.ts";
import { JSX_ATTR_RENAMES } from "../maps.ts";
import { handled, type NodeTransformRule, type TransformContext, UNHANDLED } from "../pipeline.ts";

function mapJsxTag(tagName: ts.JsxTagNameExpression, ctx: TransformContext): ts.JsxTagNameExpression {
  const f = ctx.factory;
  if (ts.isIdentifier(tagName)) {
    const renamed = ctx.plan.lucideRenames.get(tagName.text);
    if (renamed) return f.createIdentifier(renamed);
  }
  if (ts.isPropertyAccessExpression(tagName) && ts.isIdentifier(tagName.expression)) {
    const spec = ctx.plan.radixAliases.get(tagName.expression.text);
    if (spec) {
      const resolved = resolveRadixMemberName(spec, tagName.name.text);
      if (!resolved.isIntrinsic) ctx.plan.runtimeImports.add(resolved.symbol);
      return f.createIdentifier(resolved.symbol);
    }
  }
  return tagName;
}

/**
 * Normalizes polymorphic `asChild ? Slot : "tag"` expressions, JSX attribute names,
 * JSX tag names, and Radix namespace member references.
 */
export const jsxAndPrimitivesRule: NodeTransformRule = (node, ctx) => {
  const f = ctx.factory;

  if (
    ts.isConditionalExpression(node) &&
    ts.isIdentifier(node.whenTrue) &&
    node.whenTrue.text === "Slot" &&
    ts.isStringLiteral(node.whenFalse)
  ) {
    ctx.plan.runtimeImports.add("Primitive");
    return handled(
      f.updateConditionalExpression(
        node,
        ts.visitNode(node.condition, ctx.visit) as ts.Expression,
        node.questionToken,
        node.whenTrue,
        node.colonToken,
        f.createPropertyAccessExpression(
          f.createIdentifier("Primitive"),
          f.createIdentifier(node.whenFalse.text),
        ),
      ),
    );
  }

  if (
    ts.isPropertyAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    ctx.plan.radixAliases.has(node.expression.text)
  ) {
    const spec = ctx.plan.radixAliases.get(node.expression.text);
    if (spec) {
      const resolved = resolveRadixMemberName(spec, node.name.text);
      if (!resolved.isIntrinsic) ctx.plan.runtimeImports.add(resolved.symbol);
      return handled(f.createIdentifier(resolved.symbol));
    }
  }

  if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name)) {
    const renamed = JSX_ATTR_RENAMES[node.name.text];
    if (renamed) {
      const nextInit = node.initializer
        ? (ts.visitNode(node.initializer, ctx.visit) as ts.JsxAttributeValue)
        : undefined;
      return handled(f.createJsxAttribute(f.createIdentifier(renamed), nextInit));
    }
  }

  if (ts.isJsxOpeningElement(node)) {
    return handled(
      f.updateJsxOpeningElement(
        node,
        mapJsxTag(node.tagName, ctx),
        node.typeArguments,
        ts.visitNode(node.attributes, ctx.visit) as ts.JsxAttributes,
      ),
    );
  }

  if (ts.isJsxSelfClosingElement(node)) {
    return handled(
      f.updateJsxSelfClosingElement(
        node,
        mapJsxTag(node.tagName, ctx),
        node.typeArguments,
        ts.visitNode(node.attributes, ctx.visit) as ts.JsxAttributes,
      ),
    );
  }

  if (ts.isJsxClosingElement(node)) {
    return handled(f.updateJsxClosingElement(node, mapJsxTag(node.tagName, ctx)));
  }

  return UNHANDLED;
};
