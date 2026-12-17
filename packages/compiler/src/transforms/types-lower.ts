import ts from "typescript";
import type { ImportRewritePlan } from "./imports.ts";
import { HTML_ATTR_TAG_MAP } from "./maps.ts";

/**
 * Lowers `extends React.ComponentProps<"button">` or `extends React.HTMLAttributes<...>`
 * in TypeScript interface heritage clauses.
 */
export function lowerHeritageType(
  f: ts.NodeFactory,
  node: ts.ExpressionWithTypeArguments,
  plan: ImportRewritePlan,
): ts.ExpressionWithTypeArguments | undefined {
  const exprText = ts.isPropertyAccessExpression(node.expression)
    ? node.expression.name.text
    : ts.isIdentifier(node.expression)
      ? node.expression.text
      : "";

  const mappedTag = HTML_ATTR_TAG_MAP[exprText];
  if (mappedTag) {
    plan.runtimeTypeImports.add("ComponentProps");
    return f.createExpressionWithTypeArguments(f.createIdentifier("ComponentProps"), [
      f.createLiteralTypeNode(f.createStringLiteral(mappedTag)),
    ]);
  }

  if (
    (exprText === "ComponentProps" || exprText === "ComponentPropsWithoutRef") &&
    node.typeArguments?.length === 1
  ) {
    const arg = node.typeArguments[0];
    if (arg && ts.isLiteralTypeNode(arg) && ts.isStringLiteral(arg.literal)) {
      plan.runtimeTypeImports.add("ComponentProps");
      return f.createExpressionWithTypeArguments(f.createIdentifier("ComponentProps"), [arg]);
    }
  }
  return undefined;
}

/**
 * Lowers React type references (`React.ComponentProps<...>`, `React.HTMLAttributes<...>`,
 * `React.ReactNode`, `React.ElementRef<...>`) to Vela/runtime equivalents.
 */
export function lowerTypeReference(
  f: ts.NodeFactory,
  node: ts.TypeReferenceNode,
  plan: ImportRewritePlan,
): ts.TypeNode | undefined {
  const typeName = ts.isQualifiedName(node.typeName)
    ? node.typeName.right.text
    : ts.isIdentifier(node.typeName)
      ? node.typeName.text
      : "";

  if (typeName === "ReactNode") {
    plan.velaTypeImports.add("Child");
    return f.createTypeReferenceNode("Child");
  }
  if (typeName === "ElementRef") {
    return f.createTypeReferenceNode("HTMLElement");
  }

  const mappedTag = HTML_ATTR_TAG_MAP[typeName];
  if (mappedTag) {
    plan.runtimeTypeImports.add("ComponentProps");
    return f.createTypeReferenceNode(f.createIdentifier("ComponentProps"), [
      f.createLiteralTypeNode(f.createStringLiteral(mappedTag)),
    ]);
  }

  if (
    (typeName === "ComponentProps" || typeName === "ComponentPropsWithoutRef") &&
    node.typeArguments?.length === 1
  ) {
    const arg = node.typeArguments[0];
    if (arg && ts.isLiteralTypeNode(arg) && ts.isStringLiteral(arg.literal)) {
      plan.runtimeTypeImports.add("ComponentProps");
      return f.createTypeReferenceNode(f.createIdentifier("ComponentProps"), [arg]);
    }
    plan.runtimeTypeImports.add("AnyComponentProps");
    return f.createTypeReferenceNode("AnyComponentProps");
  }
  return undefined;
}
