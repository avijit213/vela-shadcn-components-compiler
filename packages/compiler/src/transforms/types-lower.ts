import type { AdapterSchema } from "@vela/shadcn-schema";
import ts from "typescript";
import type { ImportRewritePlan } from "./imports.ts";

/**
 * Lowers `extends React.ComponentProps<"button">` or `extends React.HTMLAttributes<...>`
 * in TypeScript interface heritage clauses using `adapter.types`.
 */
export function lowerHeritageType(
  f: ts.NodeFactory,
  node: ts.ExpressionWithTypeArguments,
  plan: ImportRewritePlan,
  adapter: AdapterSchema,
): ts.ExpressionWithTypeArguments | undefined {
  const exprText = ts.isPropertyAccessExpression(node.expression)
    ? node.expression.name.text
    : ts.isIdentifier(node.expression)
      ? node.expression.text
      : "";

  const mappedTag = adapter.types.htmlAttributes[exprText];
  if (mappedTag) {
    plan.runtimeTypeImports.add("ComponentProps");
    return f.createExpressionWithTypeArguments(f.createIdentifier("ComponentProps"), [
      f.createLiteralTypeNode(f.createStringLiteral(mappedTag)),
    ]);
  }

  if (adapter.types.componentPropsNames.includes(exprText) && node.typeArguments?.length === 1) {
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
 * `React.ReactNode`, `React.ElementRef<...>`) to Vela/runtime equivalents using `adapter.types`.
 */
export function lowerTypeReference(
  f: ts.NodeFactory,
  node: ts.TypeReferenceNode,
  plan: ImportRewritePlan,
  adapter: AdapterSchema,
): ts.TypeNode | undefined {
  const typeName = ts.isQualifiedName(node.typeName)
    ? node.typeName.right.text
    : ts.isIdentifier(node.typeName)
      ? node.typeName.text
      : "";

  if (typeName === "ReactNode") {
    plan.velaTypeImports.add(adapter.types.reactNodeTarget);
    return f.createTypeReferenceNode(adapter.types.reactNodeTarget);
  }
  if (typeName === "ElementRef") {
    return f.createTypeReferenceNode(adapter.types.elementRefTarget);
  }

  const mappedTag = adapter.types.htmlAttributes[typeName];
  if (mappedTag) {
    plan.runtimeTypeImports.add("ComponentProps");
    return f.createTypeReferenceNode(f.createIdentifier("ComponentProps"), [
      f.createLiteralTypeNode(f.createStringLiteral(mappedTag)),
    ]);
  }

  if (adapter.types.componentPropsNames.includes(typeName) && node.typeArguments?.length === 1) {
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
